import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

interface ParsedSession {
  nom: string;
  formation: string;
  formation_id?: number;
  formation_resolved: boolean;
  date_debut: string;
  date_fin: string;
  date_ouverture_inscription: string;
  date_fermeture_inscription: string;
  quota: number;
  duree: number;
  siege: string;
  siege_id?: number;
  partenaire?: string;
  partenaire_id?: number;
  partenaire_resolved?: boolean;
  budget_ht?: number;
  budget_ttc?: number;
  nom_formateur?: string;
  imputable_taxe?: boolean;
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

// Safely extracts and validates a cell value
const getValidatedCellValue = (row: ExcelJS.Row, columnIndex: number, fieldName: string, rowNumber: number): { value: string; error?: string } => {
  try {
    const cellValue = row.getCell(columnIndex).value;
    const stringValue = getCellValueAsString(cellValue);
    return { value: stringValue };
  } catch (error) {
    return {
      value: '',
      error: `Ligne ${rowNumber}: Erreur lors de la lecture de la colonne ${fieldName} (colonne ${columnIndex}) - ${error instanceof Error ? error.message : String(error)}`
    };
  }
};

// Parses a date value from Excel (Date object, serial number, or string)
function parseDateValue(cellValue: any): { valid: boolean; date?: Date; dateStr?: string; error?: string } {
  if (!cellValue && cellValue !== 0) {
    return { valid: false, error: "Date obligatoire" };
  }

  try {
    let date: Date;

    if (cellValue instanceof Date) {
      date = cellValue;
    } else if (typeof cellValue === 'number') {
      // Excel serial date number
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

// Resolves a formation by name or ID (read-only lookup)
async function lookupFormation(value: string): Promise<{ id?: number; resolved: boolean }> {
  const trimmed = value.trim();
  if (!trimmed) return { resolved: false };

  // Search by name (case-insensitive via default MySQL collation)
  const byName = await prisma.formation.findFirst({
    where: { nom: { equals: trimmed } },
    select: { id: true }
  });
  if (byName) return { id: byName.id, resolved: true };

  // If numeric, search by ID
  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.formation.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id, resolved: true };
  }

  // Not found - will be auto-created during import
  return { resolved: false };
}

// Resolves a siege by name, code, or ID (read-only lookup)
async function lookupSiege(value: string): Promise<{ id?: number; error?: string }> {
  const trimmed = value.trim();
  if (!trimmed) return { id: 1 }; // default

  const byNameOrCode = await prisma.siege.findFirst({
    where: {
      OR: [
        { nom: { equals: trimmed } },
        { code: { equals: trimmed } }
      ],
      actif: true
    },
    select: { id: true }
  });
  if (byNameOrCode) return { id: byNameOrCode.id };

  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.siege.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id };
  }

  // Fetch valid names for error message
  const validSieges = await prisma.siege.findMany({
    where: { actif: true },
    select: { nom: true }
  });
  const names = validSieges.map(s => s.nom).join(', ');
  return { error: `Siège "${trimmed}" introuvable (valeurs acceptées: ${names})` };
}

// Resolves a partenaire by name or ID (read-only lookup)
async function lookupPartenaire(value: string): Promise<{ id?: number; resolved: boolean }> {
  const trimmed = value.trim();
  if (!trimmed) return { resolved: true }; // empty = no partenaire, that's fine

  const byName = await prisma.partenaire.findFirst({
    where: { nom: { equals: trimmed } },
    select: { id: true }
  });
  if (byName) return { id: byName.id, resolved: true };

  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.partenaire.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id, resolved: true };
  }

  // Not found - will be auto-created during import
  return { resolved: false };
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({
        error: "Non autorisé",
        details: ["Vous devez être connecté pour importer des sessions"]
      }, { status: 401 });
    }

    if (!req.headers.get('content-type')?.includes('multipart/form-data')) {
      return NextResponse.json({
        error: "Type de contenu invalide",
        details: ["La requête doit être de type multipart/form-data"]
      }, { status: 400 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({
        error: "Aucun fichier fourni",
        details: ["Veuillez sélectionner un fichier Excel à importer"]
      }, { status: 400 });
    }

    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json({
        error: "Type de fichier invalide",
        details: [`Le fichier "${file.name}" n'est pas un fichier Excel valide`, "Formats acceptés : .xlsx ou .xls"]
      }, { status: 400 });
    }

    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({
        error: "Fichier trop volumineux",
        details: [`Le fichier fait ${Math.round(file.size / (1024 * 1024))}MB`, "Taille maximale autorisée : 10MB"]
      }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      return NextResponse.json({
        error: "Fichier Excel vide ou corrompu",
        details: ["Aucune feuille de calcul trouvée dans le fichier Excel"]
      }, { status: 400 });
    }

    if (worksheet.rowCount <= 1) {
      return NextResponse.json({
        error: "Fichier Excel sans données",
        details: [
          "Le fichier doit contenir au moins :",
          "- Une ligne d'en-têtes (ligne 1)",
          "- Une ligne de données (ligne 2)",
          `Actuellement : ${worksheet.rowCount} ligne(s) détectée(s)`
        ]
      }, { status: 400 });
    }

    const sessions: ParsedSession[] = [];
    const errors: string[] = [];
    let processedRows = 0;

    // Parse rows
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;
      processedRows++;

      try {
        const nomResult = getValidatedCellValue(row, 1, 'Nom', rowNumber);
        const formationResult = getValidatedCellValue(row, 2, 'Formation', rowNumber);
        const dateDebutResult = getValidatedCellValue(row, 3, 'Date de début', rowNumber);
        const dateFinResult = getValidatedCellValue(row, 4, 'Date de fin', rowNumber);
        const ouvertureResult = getValidatedCellValue(row, 5, 'Ouverture inscription', rowNumber);
        const fermetureResult = getValidatedCellValue(row, 6, 'Fermeture inscription', rowNumber);
        const quotaResult = getValidatedCellValue(row, 7, 'Quota', rowNumber);
        const dureeResult = getValidatedCellValue(row, 8, 'Durée', rowNumber);
        const siegeResult = getValidatedCellValue(row, 9, 'Siège', rowNumber);
        const partenaireResult = getValidatedCellValue(row, 10, 'Partenaire', rowNumber);
        const budgetHtResult = getValidatedCellValue(row, 11, 'Budget HT', rowNumber);
        const budgetTtcResult = getValidatedCellValue(row, 12, 'Budget TTC', rowNumber);
        const nomFormateurResult = getValidatedCellValue(row, 13, 'Nom du formateur', rowNumber);
        const imputableTaxeResult = getValidatedCellValue(row, 14, 'Imputable à la taxe', rowNumber);

        // Collect cell read errors
        const cellErrors = [nomResult, formationResult, dateDebutResult, dateFinResult, ouvertureResult, fermetureResult, quotaResult, dureeResult, siegeResult, partenaireResult, budgetHtResult, budgetTtcResult, nomFormateurResult, imputableTaxeResult]
          .filter(r => r.error)
          .map(r => r.error!);

        if (cellErrors.length > 0) {
          errors.push(...cellErrors);
          return;
        }

        // Required fields
        const missingFields: string[] = [];
        if (!nomResult.value) missingFields.push('Nom');
        if (!formationResult.value) missingFields.push('Formation');
        if (!dateDebutResult.value && !(row.getCell(3).value instanceof Date) && typeof row.getCell(3).value !== 'number') missingFields.push('Date de début');
        if (!dateFinResult.value && !(row.getCell(4).value instanceof Date) && typeof row.getCell(4).value !== 'number') missingFields.push('Date de fin');
        if (!ouvertureResult.value && !(row.getCell(5).value instanceof Date) && typeof row.getCell(5).value !== 'number') missingFields.push('Ouverture inscription');
        if (!fermetureResult.value && !(row.getCell(6).value instanceof Date) && typeof row.getCell(6).value !== 'number') missingFields.push('Fermeture inscription');
        if (!quotaResult.value) missingFields.push('Quota');
        if (!dureeResult.value) missingFields.push('Durée');

        if (missingFields.length > 0) {
          errors.push(`Ligne ${rowNumber}: Champs obligatoires manquants - ${missingFields.join(', ')}`);
          return;
        }

        // Parse dates
        const dateDebut = parseDateValue(row.getCell(3).value);
        const dateFin = parseDateValue(row.getCell(4).value);
        const ouverture = parseDateValue(row.getCell(5).value);
        const fermeture = parseDateValue(row.getCell(6).value);

        const dateErrors: string[] = [];
        if (!dateDebut.valid) dateErrors.push(`Ligne ${rowNumber}: Date de début - ${dateDebut.error}`);
        if (!dateFin.valid) dateErrors.push(`Ligne ${rowNumber}: Date de fin - ${dateFin.error}`);
        if (!ouverture.valid) dateErrors.push(`Ligne ${rowNumber}: Ouverture inscription - ${ouverture.error}`);
        if (!fermeture.valid) dateErrors.push(`Ligne ${rowNumber}: Fermeture inscription - ${fermeture.error}`);

        if (dateErrors.length > 0) {
          errors.push(...dateErrors);
          return;
        }

        // Parse numeric fields
        const quotaNum = parseInt(quotaResult.value);
        const dureeNum = parseInt(dureeResult.value);

        if (isNaN(quotaNum) || quotaNum < 1 || quotaNum > 1000) {
          errors.push(`Ligne ${rowNumber}: Quota invalide - "${quotaResult.value}" (doit être un entier entre 1 et 1000)`);
          return;
        }

        if (isNaN(dureeNum) || dureeNum < 1 || dureeNum > 365) {
          errors.push(`Ligne ${rowNumber}: Durée invalide - "${dureeResult.value}" (doit être un entier entre 1 et 365)`);
          return;
        }

        // Parse optional budget fields
        let budgetHt: number | undefined;
        let budgetTtc: number | undefined;
        if (budgetHtResult.value) {
          const parsed = parseFloat(budgetHtResult.value);
          if (isNaN(parsed) || parsed < 0) {
            errors.push(`Ligne ${rowNumber}: Budget HT invalide - "${budgetHtResult.value}" (doit être un nombre positif)`);
            return;
          }
          budgetHt = parsed;
        }
        if (budgetTtcResult.value) {
          const parsed = parseFloat(budgetTtcResult.value);
          if (isNaN(parsed) || parsed < 0) {
            errors.push(`Ligne ${rowNumber}: Budget TTC invalide - "${budgetTtcResult.value}" (doit être un nombre positif)`);
            return;
          }
          budgetTtc = parsed;
        }

        // Parse nom_formateur (optional, max 200)
        const nomFormateur = nomFormateurResult.value || undefined;
        if (nomFormateur && nomFormateur.length > 200) {
          errors.push(`Ligne ${rowNumber}: Nom du formateur trop long (max 200 caractères)`);
          return;
        }

        // Parse imputable_taxe (Oui/Non)
        let imputableTaxe = false;
        if (imputableTaxeResult.value) {
          const val = imputableTaxeResult.value.toLowerCase().trim();
          if (val === 'oui' || val === 'true' || val === '1') {
            imputableTaxe = true;
          } else if (val !== 'non' && val !== 'false' && val !== '0' && val !== '') {
            errors.push(`Ligne ${rowNumber}: Imputable à la taxe invalide - "${imputableTaxeResult.value}" (valeurs acceptées: Oui, Non)`);
            return;
          }
        }

        // Business rules validation
        const dDebut = dateDebut.date!;
        const dFin = dateFin.date!;
        const dOuverture = ouverture.date!;
        const dFermeture = fermeture.date!;

        if (dDebut >= dFin) {
          errors.push(`Ligne ${rowNumber}: La date de fin doit être postérieure à la date de début`);
          return;
        }

        const periodeJours = Math.ceil((dFin.getTime() - dDebut.getTime()) / (1000 * 60 * 60 * 24));
        if (periodeJours < dureeNum) {
          errors.push(`Ligne ${rowNumber}: La période totale (${periodeJours} jours) doit être au moins égale à la durée effective (${dureeNum} jours)`);
          return;
        }

        if (dOuverture >= dFermeture) {
          errors.push(`Ligne ${rowNumber}: La date de fermeture des inscriptions doit être postérieure à la date d'ouverture`);
          return;
        }

        if (dOuverture > dDebut) {
          errors.push(`Ligne ${rowNumber}: La date d'ouverture des inscriptions doit être antérieure ou égale à la date de début`);
          return;
        }

        const dateLimiteInscription = new Date(dFin);
        dateLimiteInscription.setDate(dFin.getDate() - dureeNum);
        if (dFermeture > dateLimiteInscription) {
          errors.push(`Ligne ${rowNumber}: La date de fermeture des inscriptions doit être au plus tard ${dureeNum} jours avant la fin de la session (le ${dateLimiteInscription.toISOString().split('T')[0]})`);
          return;
        }

        sessions.push({
          nom: nomResult.value,
          formation: formationResult.value,
          formation_resolved: false, // will be resolved below
          date_debut: dateDebut.dateStr!,
          date_fin: dateFin.dateStr!,
          date_ouverture_inscription: ouverture.dateStr!,
          date_fermeture_inscription: fermeture.dateStr!,
          quota: quotaNum,
          duree: dureeNum,
          siege: siegeResult.value || '',
          partenaire: partenaireResult.value || '',
          budget_ht: budgetHt,
          budget_ttc: budgetTtc,
          nom_formateur: nomFormateur,
          imputable_taxe: imputableTaxe,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(`Ligne ${rowNumber}: Erreur générale de traitement - ${errorMessage}`);
      }
    });

    // Entity resolution (read-only lookups)
    const autoCreateFormations: string[] = [];
    const autoCreatePartenaires: string[] = [];
    const resolvedSessions: ParsedSession[] = [];
    const entityErrors: string[] = [];

    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      const rowNum = i + 2; // +2 because row 1 is header, array is 0-indexed

      // Resolve formation
      const formationLookup = await lookupFormation(s.formation);
      s.formation_id = formationLookup.id;
      s.formation_resolved = formationLookup.resolved;
      if (!formationLookup.resolved && !autoCreateFormations.includes(s.formation.trim())) {
        autoCreateFormations.push(s.formation.trim());
      }

      // Resolve siege
      const siegeLookup = await lookupSiege(s.siege);
      if (siegeLookup.error) {
        entityErrors.push(`Ligne ${rowNum}: ${siegeLookup.error}`);
        continue; // Skip this session
      }
      s.siege_id = siegeLookup.id;

      // Resolve partenaire
      if (s.partenaire && s.partenaire.trim()) {
        const partenaireLookup = await lookupPartenaire(s.partenaire);
        s.partenaire_id = partenaireLookup.id;
        s.partenaire_resolved = partenaireLookup.resolved;
        if (!partenaireLookup.resolved && !autoCreatePartenaires.includes(s.partenaire.trim())) {
          autoCreatePartenaires.push(s.partenaire.trim());
        }
      } else {
        s.partenaire_resolved = true;
      }

      resolvedSessions.push(s);
    }

    // Add entity errors to the main errors array
    errors.push(...entityErrors);

    // Check for duplicate session names in DB
    const duplicates: any[] = [];
    const validSessions: ParsedSession[] = [];

    for (const s of resolvedSessions) {
      const existing = await prisma.session.findFirst({
        where: { nom: s.nom },
        select: { id: true, nom: true, formation_id: true }
      });
      if (existing) {
        duplicates.push({ session: s, existingSession: existing, duplicateType: ['nom'] });
      }
      // Even if duplicate, still include in valid (it's a soft warning)
      validSessions.push(s);
    }

    if (errors.length > 0) {
      return NextResponse.json({
        error: `${errors.length} erreur(s) de format détectée(s)`,
        details: errors,
        parsedRows: processedRows,
        totalErrors: errors.length,
        successfulRows: validSessions.length,
        sessions: validSessions,
        duplicates,
        autoCreateFormations,
        autoCreatePartenaires,
        summary: {
          fileName: file.name,
          fileSize: `${Math.round(file.size / 1024)}KB`,
          totalRows: worksheet.rowCount,
          processedRows,
          validSessions: validSessions.length,
          duplicates: duplicates.length,
          errors: errors.length
        }
      }, { status: 400 });
    }

    return NextResponse.json({
      message: "Fichier analysé avec succès",
      sessions: validSessions,
      count: validSessions.length,
      duplicates,
      duplicatesCount: duplicates.length,
      autoCreateFormations,
      autoCreatePartenaires,
      summary: {
        fileName: file.name,
        fileSize: `${Math.round(file.size / 1024)}KB`,
        totalRows: worksheet.rowCount,
        processedRows,
        validSessions: validSessions.length,
        duplicates: duplicates.length
      }
    });

  } catch (error) {
    console.error("Erreur lors de l'analyse du fichier Excel:", error);
    return NextResponse.json({
      error: "Erreur fatale lors de l'analyse du fichier Excel",
      details: [
        "Une erreur inattendue s'est produite",
        `Détails : ${error instanceof Error ? error.message : String(error)}`
      ]
    }, { status: 500 });
  }
}
