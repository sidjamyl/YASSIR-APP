import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import { brandPalette, branding } from "@/lib/branding";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = branding.workbookCreator;
    workbook.lastModifiedBy = branding.workbookCreator;
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet('Sessions Template');

    const columns: Partial<ExcelJS.Column>[] = [
      { header: 'Nom', key: 'nom', width: 25 },
      { header: 'Formation', key: 'formation', width: 25 },
      { header: 'Date de début', key: 'date_debut', width: 20 },
      { header: 'Date de fin', key: 'date_fin', width: 20 },
      { header: 'Ouverture inscription', key: 'date_ouverture_inscription', width: 22 },
      { header: 'Fermeture inscription', key: 'date_fermeture_inscription', width: 22 },
      { header: 'Quota', key: 'quota', width: 10 },
      { header: 'Durée (jours)', key: 'duree', width: 15 },
      { header: 'Siège', key: 'siege', width: 15 },
      { header: 'Partenaire', key: 'partenaire', width: 20 },
      { header: 'Budget HT', key: 'budget_ht', width: 15 },
      { header: 'Budget TTC', key: 'budget_ttc', width: 15 },
      { header: 'Nom du formateur', key: 'nom_formateur', width: 20 },
      { header: 'Imputable à la taxe', key: 'imputable_taxe', width: 20 },
    ];

    worksheet.columns = columns;

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: brandPalette.excelHeaderArgb }
    };
    headerRow.alignment = { horizontal: 'center' };

    // Sample data row
    const sampleRow = {
      nom: 'Session Février 2026',
      formation: 'Sécurité informatique',
      date_debut: '2026-03-01',
      date_fin: '2026-03-15',
      date_ouverture_inscription: '2026-02-01',
      date_fermeture_inscription: '2026-02-25',
      quota: 20,
      duree: 5,
      siege: 'Alger',
      partenaire: '',
      budget_ht: 50000,
      budget_ttc: 59500,
      nom_formateur: 'M. Dupont',
      imputable_taxe: 'Oui',
    };

    worksheet.addRow(sampleRow);

    // Fetch reference data
    const [formations, sieges, partenaires] = await Promise.all([
      prisma.formation.findMany({ select: { id: true, nom: true }, orderBy: { nom: 'asc' } }),
      prisma.siege.findMany({ where: { actif: true }, select: { id: true, nom: true, code: true }, orderBy: { nom: 'asc' } }),
      prisma.partenaire.findMany({ select: { id: true, nom: true }, orderBy: { nom: 'asc' } }),
    ]);

    // Instructions
    worksheet.addRow([]);
    worksheet.addRow(["Instructions:"]);
    worksheet.addRow(["1. Ne pas modifier les en-têtes des colonnes"]);
    worksheet.addRow(["2. Les dates doivent être au format YYYY-MM-DD (ex: 2026-03-01)"]);
    worksheet.addRow(["3. Le format attendu est .xlsx ou .xls"]);
    worksheet.addRow(["4. Formation : nom ou ID d'une formation existante. Si introuvable, une formation sera créée automatiquement"]);
    worksheet.addRow(["5. Siège : nom d'un siège existant (ne sera PAS créé automatiquement)"]);
    worksheet.addRow(["6. Partenaire : optionnel - nom ou ID. Si introuvable, un partenaire sera créé automatiquement"]);
    worksheet.addRow(["7. Quota : nombre de participants (1 à 1000)"]);
    worksheet.addRow(["8. Durée : nombre de jours effectifs de formation (1 à 365)"]);
    worksheet.addRow(["9. Budget HT : montant hors taxes (optionnel, nombre positif)"]);
    worksheet.addRow(["10. Budget TTC : montant toutes taxes comprises (optionnel, nombre positif)"]);
    worksheet.addRow(["11. Nom du formateur : nom du formateur (optionnel, max 200 caractères)"]);
    worksheet.addRow(["12. Imputable à la taxe : 'Oui' ou 'Non' (optionnel, défaut: Non)"]);
    worksheet.addRow(["13. Règles de dates :"]);
    worksheet.addRow(["   - Date de fin > Date de début"]);
    worksheet.addRow(["   - Période totale >= Durée effective"]);
    worksheet.addRow(["   - Ouverture inscription <= Date de début"]);
    worksheet.addRow(["   - Fermeture inscription > Ouverture inscription"]);
    worksheet.addRow(["   - Fermeture inscription <= Date de fin - Durée"]);
    worksheet.addRow(["14. Supprimer ces instructions et la ligne d'exemple avant de remplir le fichier"]);

    // List existing formations
    worksheet.addRow([]);
    worksheet.addRow(["Formations disponibles :"]);
    formations.forEach(f => {
      worksheet.addRow([`  ${f.nom} (ID: ${f.id})`]);
    });
    if (formations.length === 0) {
      worksheet.addRow(["  (aucune formation existante)"]);
    }

    // List existing sieges
    worksheet.addRow([]);
    worksheet.addRow(["Sièges disponibles :"]);
    sieges.forEach(s => {
      worksheet.addRow([`  ${s.nom} (code: ${s.code})`]);
    });

    // List existing partenaires
    worksheet.addRow([]);
    worksheet.addRow(["Partenaires disponibles :"]);
    partenaires.forEach(p => {
      worksheet.addRow([`  ${p.nom} (ID: ${p.id})`]);
    });
    if (partenaires.length === 0) {
      worksheet.addRow(["  (aucun partenaire existant)"]);
    }

    // Set date format for date columns
    ['date_debut', 'date_fin', 'date_ouverture_inscription', 'date_fermeture_inscription'].forEach(col => {
      worksheet.getColumn(col).numFmt = 'yyyy-mm-dd';
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        'Content-Disposition': 'attachment; filename="template-sessions.xlsx"',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    });
  } catch (error) {
    console.error("[template] Erreur lors de la génération du template:", error);
    return NextResponse.json(
      { error: "Erreur lors de la génération du template", detail: (error as Error).message },
      { status: 500 }
    );
  }
}
