import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import validator from "validator";

interface ParsedInscription {
  matricule: string;
  nom?: string;
  prenom?: string;
  utilisateur_id?: number;
  statut_inscription: string;
  convertie_en_formation: boolean;
  statut_formation: string;
  validation_manager: string;
  competence_acquise: string;
  date_inscription: string;
  has_active_mobilite?: boolean;
}

// Converts a cell value to a string
const getCellValueAsString = (cellValue: any): string => {
  if (cellValue === null || cellValue === undefined) return '';
  if (typeof cellValue === 'string') return cellValue.trim();
  if (typeof cellValue === 'number') return cellValue.toString().trim();
  if (cellValue instanceof Date) return cellValue.toISOString().split('T')[0];
  if (cellValue && typeof cellValue === 'object') {
    if (cellValue.text) return cellValue.text.toString().trim();
    if (cellValue.result !== undefined) return cellValue.result.toString().trim();
  }
  return String(cellValue).trim();
};

// Parses a date value from Excel
function parseDateValue(cellValue: any): { valid: boolean; date?: Date; dateStr?: string; error?: string } {
  if (!cellValue && cellValue !== 0) {
    return { valid: false, error: "Date obligatoire" };
  }

  try {
    let date: Date;

    if (cellValue instanceof Date) {
      date = cellValue;
    } else if (typeof cellValue === 'number') {
      date = new Date(Math.floor((cellValue - 25569) * 86400 * 1000));
    } else if (typeof cellValue === 'string') {
      const trimmed = cellValue.trim();
      if (!trimmed) return { valid: false, error: "Date obligatoire" };
      date = new Date(trimmed);
    } else if (typeof cellValue === 'object' && cellValue.result) {
      return parseDateValue(cellValue.result);
    } else {
      return { valid: false, error: "Format de date non reconnu" };
    }

    if (isNaN(date.getTime())) {
      return { valid: false, error: `Date invalide: "${cellValue}". Format attendu: YYYY-MM-DD` };
    }

    const dateStr = date.toISOString().split('T')[0];
    return { valid: true, date, dateStr };
  } catch {
    return { valid: false, error: "Erreur lors du traitement de la date" };
  }
}

const VALID_STATUT_INSCRIPTION = ['validee', 'rejetee', 'en_attente'];
const VALID_STATUT_FORMATION = ['non_faite', 'en_cours', 'completee'];
const VALID_VALIDATION = ['validee', 'en_attente'];

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authSession = await getServerSession(authOptions);
    if (!authSession?.user) {
      return NextResponse.json({
        error: "Non autorisé",
        details: ["Vous devez être connecté pour importer des inscriptions"],
      }, { status: 401 });
    }

    const { id } = await context.params;
    if (!validator.isInt(id, { min: 1 })) {
      return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
    }
    const sessionId = parseInt(id, 10);

    // Verify session exists
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        formation: {
          include: {
            postes: { select: { poste_id: true } },
          },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session non trouvée" }, { status: 404 });
    }

    if (!req.headers.get('content-type')?.includes('multipart/form-data')) {
      return NextResponse.json({
        error: "Type de contenu invalide",
        details: ["La requête doit être de type multipart/form-data"],
      }, { status: 400 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({
        error: "Aucun fichier fourni",
        details: ["Veuillez sélectionner un fichier Excel à importer"],
      }, { status: 400 });
    }

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json({
        error: "Type de fichier invalide",
        details: [`Le fichier "${file.name}" n'est pas un fichier Excel valide`, "Formats acceptés : .xlsx ou .xls"],
      }, { status: 400 });
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({
        error: "Fichier trop volumineux",
        details: [`Le fichier fait ${Math.round(file.size / (1024 * 1024))}MB`, "Taille maximale autorisée : 10MB"],
      }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      return NextResponse.json({
        error: "Fichier Excel vide ou corrompu",
        details: ["Aucune feuille de calcul trouvée dans le fichier Excel"],
      }, { status: 400 });
    }

    if (worksheet.rowCount <= 1) {
      return NextResponse.json({
        error: "Fichier Excel sans données",
        details: [
          "Le fichier doit contenir au moins :",
          "- Une ligne d'en-têtes (ligne 1)",
          "- Une ligne de données (ligne 2)",
          `Actuellement : ${worksheet.rowCount} ligne(s) détectée(s)`,
        ],
      }, { status: 400 });
    }

    // Get compatible poste IDs for non-generic formations
    const compatiblePosteIds = session.formation.generique
      ? null
      : session.formation.postes.map(fp => fp.poste_id);

    // Get existing inscriptions
    const existingInscriptions = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId },
      select: { utilisateur_id: true, rejetee: true },
    });

    const inscriptions: ParsedInscription[] = [];
    const errors: string[] = [];
    const duplicates: Array<{ inscription: ParsedInscription; existingStatus: string }> = [];
    let processedRows = 0;

    // Parse rows (synchronous part)
    const rawRows: Array<{ rowNumber: number; matricule: string; statut: string; convertie: string; statutFormation: string; validationManager: string; competenceAcquise: string; dateRaw: any }> = [];

    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;

      const matricule = getCellValueAsString(row.getCell(1).value);
      if (!matricule) return; // Skip empty rows

      processedRows++;

      const statut = getCellValueAsString(row.getCell(2).value) || 'validee';
      const convertie = getCellValueAsString(row.getCell(3).value) || 'oui';
      const statutFormation = getCellValueAsString(row.getCell(4).value) || 'non_faite';
      const validationManager = getCellValueAsString(row.getCell(5).value) || 'en_attente';
      const competenceAcquise = getCellValueAsString(row.getCell(6).value) || 'en_attente';
      const dateRaw = row.getCell(7).value;

      rawRows.push({ rowNumber, matricule, statut, convertie, statutFormation, validationManager, competenceAcquise, dateRaw });
    });

    // Async resolution for each row
    for (const row of rawRows) {
      const { rowNumber, matricule, statut, convertie, statutFormation, validationManager, competenceAcquise, dateRaw } = row;

      // Validate statut inscription
      const statutLower = statut.toLowerCase();
      if (!VALID_STATUT_INSCRIPTION.includes(statutLower)) {
        errors.push(`Ligne ${rowNumber}: Statut inscription invalide "${statut}" (valeurs acceptées: ${VALID_STATUT_INSCRIPTION.join(', ')})`);
        continue;
      }

      // Validate convertie en formation
      const convertieLower = convertie.toLowerCase();
      if (!['oui', 'non'].includes(convertieLower)) {
        errors.push(`Ligne ${rowNumber}: "Convertie en formation" invalide "${convertie}" (valeurs acceptées: oui, non)`);
        continue;
      }
      const isConvertie = convertieLower === 'oui';

      // Validate statut formation (only if convertie)
      const statutFormationLower = statutFormation.toLowerCase();
      if (isConvertie && !VALID_STATUT_FORMATION.includes(statutFormationLower)) {
        errors.push(`Ligne ${rowNumber}: Statut formation invalide "${statutFormation}" (valeurs acceptées: ${VALID_STATUT_FORMATION.join(', ')})`);
        continue;
      }

      // Validate validation manager
      const validationManagerLower = validationManager.toLowerCase();
      if (isConvertie && !VALID_VALIDATION.includes(validationManagerLower)) {
        errors.push(`Ligne ${rowNumber}: Validation manager invalide "${validationManager}" (valeurs acceptées: ${VALID_VALIDATION.join(', ')})`);
        continue;
      }

      // Validate competence acquise
      const competenceAcquiseLower = competenceAcquise.toLowerCase();
      if (isConvertie && !VALID_VALIDATION.includes(competenceAcquiseLower)) {
        errors.push(`Ligne ${rowNumber}: Compétence acquise invalide "${competenceAcquise}" (valeurs acceptées: ${VALID_VALIDATION.join(', ')})`);
        continue;
      }

      // Parse date
      let dateStr = new Date().toISOString().split('T')[0];
      if (dateRaw) {
        const dateResult = parseDateValue(dateRaw);
        if (!dateResult.valid) {
          errors.push(`Ligne ${rowNumber}: Date inscription - ${dateResult.error}`);
          continue;
        }
        dateStr = dateResult.dateStr!;
      }

      // Lookup employee by matricule
      const employee = await prisma.utilisateur.findFirst({
        where: { matricule: matricule, actif: true },
        select: {
          id: true,
          nom: true,
          prenom: true,
          matricule: true,
          mobilites: {
            where: { date_fin: null },
            include: { poste: true },
            orderBy: { date_debut: 'desc' as const },
            take: 1,
          },
        },
      });

      if (!employee) {
        // Check if exist but inactive
        const inactiveEmployee = await prisma.utilisateur.findFirst({
          where: { matricule: matricule, actif: false },
          select: { id: true },
        });
        if (inactiveEmployee) {
          errors.push(`Ligne ${rowNumber}: L'employé avec le matricule "${matricule}" est inactif`);
        } else {
          errors.push(`Ligne ${rowNumber}: Aucun employé trouvé avec le matricule "${matricule}"`);
        }
        continue;
      }

      // Check poste compatibility for non-generic formations
      if (compatiblePosteIds) {
        const currentMobilite = employee.mobilites[0];
        if (!currentMobilite) {
          errors.push(`Ligne ${rowNumber}: L'employé "${matricule}" (${employee.prenom} ${employee.nom}) n'a aucune mobilité active`);
          continue;
        }
        if (!compatiblePosteIds.includes(currentMobilite.poste_id)) {
          errors.push(`Ligne ${rowNumber}: L'employé "${matricule}" (${employee.prenom} ${employee.nom}) a le poste "${currentMobilite.poste?.nom || 'inconnu'}" qui n'est pas compatible avec cette formation`);
          continue;
        }
      }

      // Check for active mobilite (required when converting to formation)
      const hasActiveMobilite = employee.mobilites.length > 0;
      if (isConvertie && statutLower !== 'rejetee' && !hasActiveMobilite) {
        errors.push(`Ligne ${rowNumber}: L'employé "${matricule}" (${employee.prenom} ${employee.nom}) n'a pas de mobilité active (requise pour la conversion en formation)`);
        continue;
      }

      // Check for duplicates (already inscribed)
      const existingInsc = existingInscriptions.find(e => e.utilisateur_id === employee.id);
      const parsed: ParsedInscription = {
        matricule,
        nom: employee.nom,
        prenom: employee.prenom,
        utilisateur_id: employee.id,
        statut_inscription: statutLower,
        convertie_en_formation: isConvertie,
        statut_formation: statutFormationLower,
        validation_manager: validationManagerLower,
        competence_acquise: competenceAcquiseLower,
        date_inscription: dateStr,
        has_active_mobilite: hasActiveMobilite,
      };

      if (existingInsc) {
        duplicates.push({
          inscription: parsed,
          existingStatus: existingInsc.rejetee ? 'rejetée' : 'inscrit',
        });
        // Still include in valid list (soft warning - will be skipped during import)
      }

      inscriptions.push(parsed);
    }

    if (errors.length > 0) {
      return NextResponse.json({
        error: `${errors.length} erreur(s) de format détectée(s)`,
        details: errors,
        parsedRows: processedRows,
        totalErrors: errors.length,
        successfulRows: inscriptions.length,
        inscriptions,
        duplicates,
        summary: {
          fileName: file.name,
          fileSize: `${Math.round(file.size / 1024)}KB`,
          totalRows: worksheet.rowCount,
          processedRows,
          validInscriptions: inscriptions.length,
          duplicates: duplicates.length,
          errors: errors.length,
        },
      }, { status: 400 });
    }

    return NextResponse.json({
      message: "Fichier analysé avec succès",
      inscriptions,
      count: inscriptions.length,
      duplicates,
      duplicatesCount: duplicates.length,
      summary: {
        fileName: file.name,
        fileSize: `${Math.round(file.size / 1024)}KB`,
        totalRows: worksheet.rowCount,
        processedRows,
        validInscriptions: inscriptions.length,
        duplicates: duplicates.length,
      },
    });
  } catch (error) {
    console.error("Erreur lors de l'analyse du fichier Excel:", error);
    return NextResponse.json({
      error: "Erreur fatale lors de l'analyse du fichier Excel",
      details: [
        "Une erreur inattendue s'est produite",
        `Détails : ${error instanceof Error ? error.message : String(error)}`,
      ],
    }, { status: 500 });
  }
}
