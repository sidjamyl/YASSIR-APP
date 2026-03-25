import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

interface ParsedFormation {
  nom: string;
  description: string;
  obligatoire: boolean;
  generique: boolean;
  type: "interne" | "externe";
  delai_validation: number;
  postes: string;
  postes_resolved: boolean;
  postes_ids: number[];
  postes_not_found: string[];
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

// Parse a boolean value from various representations
function parseBoolean(value: string, defaultValue: boolean): boolean {
  const lower = value.toLowerCase().trim();
  if (['oui', 'true', '1', 'yes', 'vrai'].includes(lower)) return true;
  if (['non', 'false', '0', 'no', 'faux'].includes(lower)) return false;
  return defaultValue;
}

// Parse type value
function parseType(value: string): "interne" | "externe" {
  const lower = value.toLowerCase().trim();
  if (lower === 'externe') return 'externe';
  return 'interne';
}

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

// Lookup a poste by name or ID (read-only)
async function lookupPoste(value: string): Promise<{ id?: number; found: boolean }> {
  const trimmed = value.trim();
  if (!trimmed) return { found: false };

  // Search by name (case-insensitive)
  const byName = await prisma.poste.findFirst({
    where: { nom: { equals: trimmed } },
    select: { id: true }
  });
  if (byName) return { id: byName.id, found: true };

  // If numeric, search by ID
  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.poste.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id, found: true };
  }

  return { found: false };
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({
        error: "Non autorisé",
        details: ["Vous devez être connecté pour importer des formations"]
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

    const formations: ParsedFormation[] = [];
    const errors: string[] = [];
    let processedRows = 0;

    // Parse rows
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return;
      processedRows++;

      try {
        const nomResult = getValidatedCellValue(row, 1, 'Nom', rowNumber);
        const descriptionResult = getValidatedCellValue(row, 2, 'Description', rowNumber);
        const obligatoireResult = getValidatedCellValue(row, 3, 'Obligatoire', rowNumber);
        const generiqueResult = getValidatedCellValue(row, 4, 'Générique', rowNumber);
        const typeResult = getValidatedCellValue(row, 5, 'Type', rowNumber);
        const delaiResult = getValidatedCellValue(row, 6, 'Délai validation', rowNumber);
        const postesResult = getValidatedCellValue(row, 7, 'Postes', rowNumber);

        // Collect cell read errors
        const cellErrors = [nomResult, descriptionResult, obligatoireResult, generiqueResult, typeResult, delaiResult, postesResult]
          .filter(r => r.error)
          .map(r => r.error!);

        if (cellErrors.length > 0) {
          errors.push(...cellErrors);
          return;
        }

        // Required fields
        const missingFields: string[] = [];
        if (!nomResult.value) missingFields.push('Nom');
        if (!descriptionResult.value) missingFields.push('Description');

        if (missingFields.length > 0) {
          errors.push(`Ligne ${rowNumber}: Champs obligatoires manquants - ${missingFields.join(', ')}`);
          return;
        }

        // Validate nom length
        if (nomResult.value.length > 200) {
          errors.push(`Ligne ${rowNumber}: Le nom dépasse 200 caractères (${nomResult.value.length})`);
          return;
        }

        // Validate description length
        if (descriptionResult.value.length > 5000) {
          errors.push(`Ligne ${rowNumber}: La description dépasse 5000 caractères (${descriptionResult.value.length})`);
          return;
        }

        // Parse boolean fields
        const obligatoire = parseBoolean(obligatoireResult.value, false);
        const generique = parseBoolean(generiqueResult.value, true);

        // Validate obligatoire value if provided
        if (obligatoireResult.value && !['oui', 'non', 'true', 'false', '1', '0', 'yes', 'no', 'vrai', 'faux'].includes(obligatoireResult.value.toLowerCase().trim())) {
          errors.push(`Ligne ${rowNumber}: Valeur "Obligatoire" non reconnue : "${obligatoireResult.value}" (attendu: Oui/Non)`);
          return;
        }

        // Validate generique value if provided
        if (generiqueResult.value && !['oui', 'non', 'true', 'false', '1', '0', 'yes', 'no', 'vrai', 'faux'].includes(generiqueResult.value.toLowerCase().trim())) {
          errors.push(`Ligne ${rowNumber}: Valeur "Générique" non reconnue : "${generiqueResult.value}" (attendu: Oui/Non)`);
          return;
        }

        // Parse type
        const type = parseType(typeResult.value);
        if (typeResult.value && !['interne', 'externe'].includes(typeResult.value.toLowerCase().trim())) {
          errors.push(`Ligne ${rowNumber}: Type non reconnu : "${typeResult.value}" (attendu: interne ou externe)`);
          return;
        }

        // Parse delai_validation
        let delai_validation = 7;
        if (delaiResult.value) {
          const delaiNum = parseInt(delaiResult.value);
          if (isNaN(delaiNum) || delaiNum < 1 || delaiNum > 365) {
            errors.push(`Ligne ${rowNumber}: Délai de validation invalide : "${delaiResult.value}" (doit être un entier entre 1 et 365)`);
            return;
          }
          delai_validation = delaiNum;
        }

        formations.push({
          nom: nomResult.value,
          description: descriptionResult.value,
          obligatoire,
          generique,
          type,
          delai_validation,
          postes: postesResult.value,
          postes_resolved: true, // will be resolved below
          postes_ids: [],
          postes_not_found: [],
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(`Ligne ${rowNumber}: Erreur générale de traitement - ${errorMessage}`);
      }
    });

    // Entity resolution (read-only lookups)
    const resolvedFormations: ParsedFormation[] = [];
    const autoCreatePostes: string[] = [];

    for (let i = 0; i < formations.length; i++) {
      const f = formations[i];

      // Resolve postes if provided
      if (f.postes && f.postes.trim()) {
        const posteNames = f.postes.split(',').map(p => p.trim()).filter(p => p.length > 0);
        const resolvedIds: number[] = [];
        const notFound: string[] = [];

        for (const posteName of posteNames) {
          const lookup = await lookupPoste(posteName);
          if (lookup.found && lookup.id) {
            resolvedIds.push(lookup.id);
          } else {
            notFound.push(posteName);
            // Track for auto-creation (not an error)
            if (!autoCreatePostes.includes(posteName)) {
              autoCreatePostes.push(posteName);
            }
          }
        }

        f.postes_ids = resolvedIds;
        f.postes_not_found = notFound;
        f.postes_resolved = notFound.length === 0;
      }

      resolvedFormations.push(f);
    }

    // Check for duplicate formation names in DB
    const duplicates: any[] = [];
    const validFormations: ParsedFormation[] = [];

    for (const f of resolvedFormations) {
      const existing = await prisma.formation.findFirst({
        where: { nom: f.nom },
        select: { id: true, nom: true }
      });
      if (existing) {
        duplicates.push({ formation: f, existingFormation: existing, duplicateType: ['nom'] });
      }
      // Even if duplicate, still include in valid (it's a soft warning)
      validFormations.push(f);
    }

    if (errors.length > 0) {
      return NextResponse.json({
        error: `${errors.length} erreur(s) de format détectée(s)`,
        details: errors,
        parsedRows: processedRows,
        totalErrors: errors.length,
        successfulRows: validFormations.length,
        formations: validFormations,
        duplicates,
        autoCreatePostes,
        summary: {
          fileName: file.name,
          fileSize: `${Math.round(file.size / 1024)}KB`,
          totalRows: worksheet.rowCount,
          processedRows,
          validFormations: validFormations.length,
          duplicates: duplicates.length,
          errors: errors.length
        }
      }, { status: 400 });
    }

    return NextResponse.json({
      message: "Fichier analysé avec succès",
      formations: validFormations,
      count: validFormations.length,
      duplicates,
      duplicatesCount: duplicates.length,
      autoCreatePostes,
      summary: {
        fileName: file.name,
        fileSize: `${Math.round(file.size / 1024)}KB`,
        totalRows: worksheet.rowCount,
        processedRows,
        validFormations: validFormations.length,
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
