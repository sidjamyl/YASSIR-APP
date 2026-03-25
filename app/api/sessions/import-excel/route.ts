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

// Resolves a formation by name or ID. Creates if not found.
async function resolveFormation(value: string): Promise<{ id: number; created: boolean }> {
  const trimmed = value.trim();

  // Search by name
  const byName = await prisma.formation.findFirst({
    where: { nom: { equals: trimmed } },
    select: { id: true }
  });
  if (byName) return { id: byName.id, created: false };

  // If numeric, search by ID
  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.formation.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id, created: false };
  }

  // Auto-create
  const newFormation = await prisma.formation.create({
    data: {
      nom: trimmed,
      obligatoire: false,
      description: "Créé par import - à compléter",
      generique: true,
      type: "interne",
      created_by_import: true,
    }
  });
  return { id: newFormation.id, created: true };
}

// Resolves a siege by name, code, or ID. Returns error if not found.
async function resolveSiege(value: string): Promise<{ id: number | null; error?: string }> {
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

  const validSieges = await prisma.siege.findMany({
    where: { actif: true },
    select: { nom: true }
  });
  const names = validSieges.map(s => s.nom).join(', ');
  return { id: null, error: `Siège "${trimmed}" introuvable (valeurs acceptées: ${names})` };
}

// Resolves a partenaire by name or ID. Creates if not found.
async function resolvePartenaire(value: string): Promise<{ id: number | null; created: boolean }> {
  const trimmed = value.trim();
  if (!trimmed) return { id: null, created: false };

  const byName = await prisma.partenaire.findFirst({
    where: { nom: { equals: trimmed } },
    select: { id: true }
  });
  if (byName) return { id: byName.id, created: false };

  if (/^\d+$/.test(trimmed)) {
    const byId = await prisma.partenaire.findUnique({
      where: { id: parseInt(trimmed) },
      select: { id: true }
    });
    if (byId) return { id: byId.id, created: false };
  }

  // Auto-create
  const newPartenaire = await prisma.partenaire.create({
    data: {
      nom: trimmed,
      type: "autre",
      description: "Créé par import - à compléter",
      created_by_import: true,
    }
  });
  return { id: newPartenaire.id, created: true };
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

    // Parse rows into session data
    interface RowData {
      nom: string;
      formation: string;
      dateDebutRaw: any;
      dateFinRaw: any;
      ouvertureRaw: any;
      fermetureRaw: any;
      quota: number;
      duree: number;
      siege: string;
      partenaire: string;
      budget_ht?: number;
      budget_ttc?: number;
      nom_formateur?: string;
      imputable_taxe: boolean;
    }

    const rows: RowData[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const nom = getCellValueAsString(row.getCell(1).value);
      const formation = getCellValueAsString(row.getCell(2).value);
      const quota = parseInt(getCellValueAsString(row.getCell(7).value));
      const duree = parseInt(getCellValueAsString(row.getCell(8).value));
      const siege = getCellValueAsString(row.getCell(9).value);
      const partenaire = getCellValueAsString(row.getCell(10).value);
      const budgetHtStr = getCellValueAsString(row.getCell(11).value);
      const budgetTtcStr = getCellValueAsString(row.getCell(12).value);
      const nomFormateur = getCellValueAsString(row.getCell(13).value);
      const imputableTaxeStr = getCellValueAsString(row.getCell(14).value);

      if (!nom && !formation) return; // Skip empty rows

      // Parse budget values
      let budget_ht: number | undefined;
      let budget_ttc: number | undefined;
      if (budgetHtStr) {
        const parsed = parseFloat(budgetHtStr);
        if (!isNaN(parsed) && parsed >= 0) budget_ht = parsed;
      }
      if (budgetTtcStr) {
        const parsed = parseFloat(budgetTtcStr);
        if (!isNaN(parsed) && parsed >= 0) budget_ttc = parsed;
      }

      // Parse imputable_taxe
      let imputable_taxe = false;
      if (imputableTaxeStr) {
        const val = imputableTaxeStr.toLowerCase().trim();
        imputable_taxe = val === 'oui' || val === 'true' || val === '1';
      }

      rows.push({
        nom,
        formation,
        dateDebutRaw: row.getCell(3).value,
        dateFinRaw: row.getCell(4).value,
        ouvertureRaw: row.getCell(5).value,
        fermetureRaw: row.getCell(6).value,
        quota: isNaN(quota) ? 0 : quota,
        duree: isNaN(duree) ? 0 : duree,
        siege,
        partenaire,
        budget_ht,
        budget_ttc,
        nom_formateur: nomFormateur || undefined,
        imputable_taxe,
      });
    });

    const result = {
      total: rows.length,
      successful: 0,
      failed: 0,
      skipped: 0,
      errors: [] as Array<{ session: any; error: string }>,
      duplicates: [] as Array<{ session: any; existingSession: any; duplicateType: string[] }>,
      autoCreated: {
        formations: [] as string[],
        partenaires: [] as string[],
      }
    };

    for (const rowData of rows) {
      try {
        // Basic field checks
        if (!rowData.nom || !rowData.formation) {
          result.failed++;
          result.errors.push({ session: rowData, error: `Session "${rowData.nom || '(vide)'}": Nom et Formation sont obligatoires` });
          continue;
        }

        // Parse dates
        const dateDebut = parseDateToISO(rowData.dateDebutRaw);
        const dateFin = parseDateToISO(rowData.dateFinRaw);
        const ouverture = parseDateToISO(rowData.ouvertureRaw);
        const fermeture = parseDateToISO(rowData.fermetureRaw);

        if (!dateDebut || !dateFin || !ouverture || !fermeture) {
          result.failed++;
          const missing = [];
          if (!dateDebut) missing.push('Date de début');
          if (!dateFin) missing.push('Date de fin');
          if (!ouverture) missing.push('Ouverture inscription');
          if (!fermeture) missing.push('Fermeture inscription');
          result.errors.push({ session: rowData, error: `Session "${rowData.nom}": Dates invalides ou manquantes - ${missing.join(', ')}` });
          continue;
        }

        if (rowData.quota < 1 || rowData.quota > 1000) {
          result.failed++;
          result.errors.push({ session: rowData, error: `Session "${rowData.nom}": Quota invalide (${rowData.quota}), doit être entre 1 et 1000` });
          continue;
        }

        if (rowData.duree < 1 || rowData.duree > 365) {
          result.failed++;
          result.errors.push({ session: rowData, error: `Session "${rowData.nom}": Durée invalide (${rowData.duree}), doit être entre 1 et 365` });
          continue;
        }

        // Resolve formation
        const formationResult = await resolveFormation(rowData.formation);
        if (formationResult.created && !result.autoCreated.formations.includes(rowData.formation.trim())) {
          result.autoCreated.formations.push(rowData.formation.trim());
        }

        // Resolve siege
        const siegeResult = await resolveSiege(rowData.siege);
        if (siegeResult.error) {
          result.failed++;
          result.errors.push({ session: rowData, error: `Session "${rowData.nom}": ${siegeResult.error}` });
          continue;
        }

        // Resolve partenaire
        const partenaireResult = await resolvePartenaire(rowData.partenaire);
        if (partenaireResult.created && !result.autoCreated.partenaires.includes(rowData.partenaire.trim())) {
          result.autoCreated.partenaires.push(rowData.partenaire.trim());
        }

        // Create session
        await prisma.session.create({
          data: {
            formation_id: formationResult.id,
            nom: rowData.nom,
            date_debut: dateDebut,
            date_fin: dateFin,
            date_ouverture_inscription: ouverture,
            date_fermeture_inscription: fermeture,
            quota: rowData.quota,
            durée: rowData.duree,
            statut: "planifiee",
            siege_id: siegeResult.id!,
            partenaire_id: partenaireResult.id,
            budget_ht: rowData.budget_ht,
            budget_ttc: rowData.budget_ttc,
            nom_formateur: rowData.nom_formateur || null,
            imputable_taxe: rowData.imputable_taxe,
          }
        });

        result.successful++;
      } catch (error: any) {
        console.error(`Erreur création session: ${rowData.nom}`, error);
        result.failed++;

        let errorMessage = error.message || "Erreur inconnue";

        if (error.code === 'P2003') {
          const fieldName = error.meta?.field_name || "";
          if (fieldName.includes('formation_id')) {
            errorMessage = `Formation invalide ou introuvable pour la session "${rowData.nom}"`;
          } else if (fieldName.includes('siege_id')) {
            errorMessage = `Siège invalide ou introuvable pour la session "${rowData.nom}"`;
          } else {
            errorMessage = `Erreur de contrainte de clé étrangère: ${fieldName}`;
          }
        } else if (error.code === 'P2002') {
          const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(', ') : error.meta?.target;
          errorMessage = `Valeur en doublon détectée: ${target}`;
        }

        result.errors.push({ session: rowData, error: errorMessage });
      }
    }

    const responseData = {
      ...result,
      message: `Importation terminée: ${result.successful} créées, ${result.failed} erreurs, ${result.skipped} doublons ignorés`,
    };

    if (result.successful === 0 && result.failed > 0) {
      return NextResponse.json({
        ...responseData,
        error: `Aucune session n'a pu être importée: ${result.failed} erreurs`
      }, { status: 400 });
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Erreur lors de l'importation:", error);
    return NextResponse.json({ error: "Erreur lors du traitement du fichier" }, { status: 500 });
  }
}
