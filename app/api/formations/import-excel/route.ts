import { NextRequest, NextResponse } from "next/server";
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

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

// Resolve a poste by name or ID. Creates if not found.
async function resolvePoste(value: string): Promise<{ id: number; created: boolean }> {
  const trimmed = value.trim();
  if (!trimmed) return { id: 0, created: false };

  const byName = await prisma.poste.findFirst({
    where: { nom: { equals: trimmed } },
    select: { id: true }
  });
  if (byName) return { id: byName.id, created: false };

  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.poste.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id, created: false };
  }

  // Auto-create the poste
  const newPoste = await prisma.poste.create({
    data: {
      nom: trimmed,
      description: "Créé par import - à compléter",
    }
  });
  return { id: newPoste.id, created: true };
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé - Session invalide" }, { status: 401 });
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

    // Parse rows into formation data
    interface RowData {
      nom: string;
      description: string;
      obligatoire: boolean;
      generique: boolean;
      type: "interne" | "externe";
      delai_validation: number;
      postes: string;
    }

    const rows: RowData[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const nom = getCellValueAsString(row.getCell(1).value);
      const description = getCellValueAsString(row.getCell(2).value);
      const obligatoireStr = getCellValueAsString(row.getCell(3).value);
      const generiqueStr = getCellValueAsString(row.getCell(4).value);
      const typeStr = getCellValueAsString(row.getCell(5).value);
      const delaiStr = getCellValueAsString(row.getCell(6).value);
      const postes = getCellValueAsString(row.getCell(7).value);

      if (!nom && !description) return; // Skip empty rows

      const obligatoire = parseBoolean(obligatoireStr, false);
      const generique = parseBoolean(generiqueStr, true);
      const type = typeStr.toLowerCase().trim() === 'externe' ? 'externe' as const : 'interne' as const;
      const delai_validation = delaiStr ? parseInt(delaiStr) : 7;

      rows.push({
        nom,
        description,
        obligatoire,
        generique,
        type,
        delai_validation: isNaN(delai_validation) ? 7 : delai_validation,
        postes,
      });
    });

    const result = {
      total: rows.length,
      successful: 0,
      failed: 0,
      errors: [] as Array<{ formation: any; error: string }>,
      autoCreated: {
        postes: [] as string[],
      },
      message: '',
    };

    for (const rowData of rows) {
      try {
        // Basic field checks
        if (!rowData.nom) {
          result.failed++;
          result.errors.push({ formation: rowData, error: `Formation "${rowData.nom || '(vide)'}": Le nom est obligatoire` });
          continue;
        }

        if (!rowData.description) {
          result.failed++;
          result.errors.push({ formation: rowData, error: `Formation "${rowData.nom}": La description est obligatoire` });
          continue;
        }

        if (rowData.nom.length > 200) {
          result.failed++;
          result.errors.push({ formation: rowData, error: `Formation "${rowData.nom}": Le nom dépasse 200 caractères` });
          continue;
        }

        if (rowData.description.length > 5000) {
          result.failed++;
          result.errors.push({ formation: rowData, error: `Formation "${rowData.nom}": La description dépasse 5000 caractères` });
          continue;
        }

        if (rowData.delai_validation < 1 || rowData.delai_validation > 365) {
          result.failed++;
          result.errors.push({ formation: rowData, error: `Formation "${rowData.nom}": Délai de validation invalide (${rowData.delai_validation}), doit être entre 1 et 365` });
          continue;
        }

        // Resolve postes if provided
        const resolvedPosteIds: number[] = [];
        if (rowData.postes && rowData.postes.trim() && !rowData.generique) {
          const posteNames = rowData.postes.split(',').map(p => p.trim()).filter(p => p.length > 0);

          for (const posteName of posteNames) {
            const posteResult = await resolvePoste(posteName);
            if (posteResult.id) {
              resolvedPosteIds.push(posteResult.id);
              if (posteResult.created && !result.autoCreated.postes.includes(posteName)) {
                result.autoCreated.postes.push(posteName);
              }
            }
          }
        }

        // Create formation
        const formation = await prisma.formation.create({
          data: {
            nom: rowData.nom,
            description: rowData.description,
            obligatoire: rowData.obligatoire,
            generique: rowData.generique,
            type: rowData.type,
            delai_validation: rowData.delai_validation,
            created_by_import: true,
          }
        });

        // Create poste relationships if any
        if (resolvedPosteIds.length > 0 && !rowData.generique) {
          await prisma.formationPoste.createMany({
            data: resolvedPosteIds.map(posteId => ({
              formation_id: formation.id,
              poste_id: posteId
            }))
          });
        }

        result.successful++;
      } catch (error: any) {
        console.error(`Erreur création formation: ${rowData.nom}`, error);
        result.failed++;

        let errorMessage = error.message || "Erreur inconnue";

        if (error.code === 'P2002') {
          const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(', ') : error.meta?.target;
          errorMessage = `Valeur en doublon détectée: ${target}`;
        } else if (error.code === 'P2003') {
          const fieldName = error.meta?.field_name || "";
          errorMessage = `Erreur de contrainte de clé étrangère: ${fieldName}`;
        }

        result.errors.push({ formation: rowData, error: errorMessage });
      }
    }

    let msg = `Importation terminée: ${result.successful} créées, ${result.failed} erreurs`;
    if (result.autoCreated.postes.length > 0) {
      msg += `, ${result.autoCreated.postes.length} poste(s) créé(s)`;
    }
    result.message = msg;

    if (result.successful === 0 && result.failed > 0) {
      return NextResponse.json({
        ...result,
        error: `Aucune formation n'a pu être importée: ${result.failed} erreurs`
      }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Erreur lors de l'importation:", error);
    return NextResponse.json({ error: "Erreur lors du traitement du fichier" }, { status: 500 });
  }
}
