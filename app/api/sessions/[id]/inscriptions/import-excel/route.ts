import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import validator from "validator";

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

// Parses a date value from Excel into an ISO string
function parseDateToISO(cellValue: any): string | null {
  if (!cellValue && cellValue !== 0) return null;

  try {
    let date: Date;

    if (cellValue instanceof Date) {
      date = cellValue;
    } else if (typeof cellValue === 'number') {
      date = new Date(Math.floor((cellValue - 25569) * 86400 * 1000));
    } else if (typeof cellValue === 'string') {
      const trimmed = cellValue.trim();
      if (!trimmed) return null;
      if (trimmed.includes('T')) return trimmed;
      date = new Date(trimmed);
    } else if (typeof cellValue === 'object' && cellValue.result) {
      return parseDateToISO(cellValue.result);
    } else {
      return null;
    }

    if (isNaN(date.getTime())) return null;
    return date.toISOString();
  } catch {
    return null;
  }
}

const VALID_STATUT_INSCRIPTION = ['validee', 'rejetee', 'en_attente'];
const VALID_STATUT_FORMATION = ['non_faite', 'en_cours', 'completee'];
const VALID_VALIDATION = ['validee', 'en_attente'];

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authSession = await getServerSession(authOptions);
    if (!authSession?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { id } = await context.params;
    if (!validator.isInt(id, { min: 1 })) {
      return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
    }
    const sessionId = parseInt(id, 10);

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

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return NextResponse.json({ error: "Aucune feuille de calcul trouvée" }, { status: 400 });
    }

    // Get compatible poste IDs for non-generic formations
    const compatiblePosteIds = session.formation.generique
      ? null
      : session.formation.postes.map(fp => fp.poste_id);

    // Get existing inscriptions to detect duplicates
    const existingInscriptions = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId },
      select: { utilisateur_id: true, rejetee: true },
    });
    const existingUserIds = existingInscriptions.map(e => e.utilisateur_id);

    // Parse rows
    interface RowData {
      matricule: string;
      statut: string;
      convertie: string;
      statutFormation: string;
      validationManager: string;
      competenceAcquise: string;
      dateRaw: any;
    }

    const rows: RowData[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const matricule = getCellValueAsString(row.getCell(1).value);
      if (!matricule) return; // Skip empty rows

      rows.push({
        matricule,
        statut: getCellValueAsString(row.getCell(2).value) || 'validee',
        convertie: getCellValueAsString(row.getCell(3).value) || 'oui',
        statutFormation: getCellValueAsString(row.getCell(4).value) || 'non_faite',
        validationManager: getCellValueAsString(row.getCell(5).value) || 'en_attente',
        competenceAcquise: getCellValueAsString(row.getCell(6).value) || 'en_attente',
        dateRaw: row.getCell(7).value,
      });
    });

    const result = {
      total: rows.length,
      successful: 0,
      failed: 0,
      skipped: 0,
      errors: [] as Array<{ matricule: string; error: string }>,
    };

    for (const rowData of rows) {
      try {
        // Validate statut inscription
        const statutLower = rowData.statut.toLowerCase();
        if (!VALID_STATUT_INSCRIPTION.includes(statutLower)) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: `Statut inscription invalide "${rowData.statut}"` });
          continue;
        }

        // Validate convertie
        const convertieLower = rowData.convertie.toLowerCase();
        if (!['oui', 'non'].includes(convertieLower)) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: `"Convertie en formation" invalide "${rowData.convertie}"` });
          continue;
        }
        const isConvertie = convertieLower === 'oui';

        // Validate statut formation
        const statutFormationLower = rowData.statutFormation.toLowerCase();
        if (isConvertie && !VALID_STATUT_FORMATION.includes(statutFormationLower)) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: `Statut formation invalide "${rowData.statutFormation}"` });
          continue;
        }

        // Validate validation manager
        const validationManagerLower = rowData.validationManager.toLowerCase();
        if (isConvertie && !VALID_VALIDATION.includes(validationManagerLower)) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: `Validation manager invalide "${rowData.validationManager}"` });
          continue;
        }

        // Validate competence acquise
        const competenceAcquiseLower = rowData.competenceAcquise.toLowerCase();
        if (isConvertie && !VALID_VALIDATION.includes(competenceAcquiseLower)) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: `Compétence acquise invalide "${rowData.competenceAcquise}"` });
          continue;
        }

        // Parse date
        let dateInscription = new Date().toISOString();
        if (rowData.dateRaw) {
          const parsed = parseDateToISO(rowData.dateRaw);
          if (!parsed) {
            result.failed++;
            result.errors.push({ matricule: rowData.matricule, error: "Date d'inscription invalide" });
            continue;
          }
          dateInscription = parsed;
        }

        // Lookup employee
        const employee = await prisma.utilisateur.findFirst({
          where: { matricule: rowData.matricule, actif: true },
          select: {
            id: true,
            nom: true,
            prenom: true,
            mobilites: {
              where: { date_fin: null },
              include: { poste: true },
              orderBy: { date_debut: 'desc' as const },
              take: 1,
            },
          },
        });

        if (!employee) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: `Employé introuvable ou inactif` });
          continue;
        }

        // Check duplicate
        if (existingUserIds.includes(employee.id)) {
          result.skipped++;
          continue;
        }

        // Check poste compatibility
        if (compatiblePosteIds) {
          const currentMobilite = employee.mobilites[0];
          if (!currentMobilite || !compatiblePosteIds.includes(currentMobilite.poste_id)) {
            result.failed++;
            result.errors.push({
              matricule: rowData.matricule,
              error: `Poste "${currentMobilite?.poste?.nom || 'aucun'}" incompatible avec la formation`,
            });
            continue;
          }
        }

        // Check active mobilite for formation conversion
        const currentMobilite = employee.mobilites[0];
        if (isConvertie && statutLower !== 'rejetee' && !currentMobilite) {
          result.failed++;
          result.errors.push({ matricule: rowData.matricule, error: "Pas de mobilité active pour la conversion en formation" });
          continue;
        }

        // Create inscription and optionally formation assignee
        const isValidee = statutLower === 'validee';
        const isRejetee = statutLower === 'rejetee';

        await prisma.$transaction(async (tx) => {
          // Create inscription
          await tx.sessionInscription.create({
            data: {
              session_id: sessionId,
              utilisateur_id: employee.id,
              statut: "non_faite",
              date_inscription: new Date(dateInscription),
              validee: isValidee,
              convertie_en_formation: isConvertie && !isRejetee,
              rejetee: isRejetee,
            },
          });

          // Create FormationAssignee if needed
          if (isConvertie && !isRejetee && currentMobilite) {
            // Check if already assigned
            const alreadyAssigned = await tx.formationAssignee.findFirst({
              where: {
                utilisateur_id: employee.id,
                formation_id: session.formation_id,
                session_id: sessionId,
              },
            });

            if (!alreadyAssigned) {
              await tx.formationAssignee.create({
                data: {
                  utilisateur_id: employee.id,
                  formation_id: session.formation_id,
                  mobilite_id: currentMobilite.id,
                  session_id: sessionId,
                  date_assignation: new Date(),
                  statut: statutFormationLower as any,
                  date_debut: session.date_debut,
                  date_fin: session.date_fin,
                  competence_acquise: competenceAcquiseLower as any,
                  valide_par_manager: validationManagerLower as any,
                },
              });
            }
          }
        });

        // Track this user as existing to prevent duplicates within the same import
        existingUserIds.push(employee.id);
        result.successful++;
      } catch (error: any) {
        console.error(`Erreur import inscription: ${rowData.matricule}`, error);
        result.failed++;
        result.errors.push({
          matricule: rowData.matricule,
          error: error.message || "Erreur inconnue",
        });
      }
    }

    const responseData = {
      ...result,
      message: `Importation terminée: ${result.successful} créées, ${result.failed} erreurs, ${result.skipped} doublons ignorés`,
    };

    if (result.successful === 0 && result.failed > 0) {
      return NextResponse.json({
        ...responseData,
        error: `Aucune inscription n'a pu être importée: ${result.failed} erreurs`,
      }, { status: 400 });
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Erreur lors de l'importation:", error);
    return NextResponse.json({ error: "Erreur lors du traitement du fichier" }, { status: 500 });
  }
}
