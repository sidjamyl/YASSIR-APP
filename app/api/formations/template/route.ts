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

    const worksheet = workbook.addWorksheet('Formations Template');

    const columns: Partial<ExcelJS.Column>[] = [
      { header: 'Nom', key: 'nom', width: 30 },
      { header: 'Description', key: 'description', width: 50 },
      { header: 'Obligatoire', key: 'obligatoire', width: 15 },
      { header: 'Générique', key: 'generique', width: 15 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Délai validation (jours)', key: 'delai_validation', width: 22 },
      { header: 'Postes', key: 'postes', width: 40 },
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
      nom: 'Sécurité informatique',
      description: 'Formation sur les bonnes pratiques de sécurité informatique en entreprise',
      obligatoire: 'Oui',
      generique: 'Non',
      type: 'interne',
      delai_validation: 7,
      postes: 'Développeur, Chef de projet',
    };

    worksheet.addRow(sampleRow);

    // Fetch reference data
    const postes = await prisma.poste.findMany({
      select: { id: true, nom: true },
      orderBy: { nom: 'asc' }
    });

    // Instructions
    worksheet.addRow([]);
    worksheet.addRow(["Instructions :"]);
    worksheet.addRow(["1. Ne pas modifier les en-têtes des colonnes"]);
    worksheet.addRow(["2. Le format attendu est .xlsx ou .xls"]);
    worksheet.addRow(["3. Nom : obligatoire, identifie la formation (max 200 caractères)"]);
    worksheet.addRow(["4. Description : obligatoire, décrit la formation (max 1000 caractères)"]);
    worksheet.addRow(["5. Obligatoire : Oui ou Non (défaut : Non)"]);
    worksheet.addRow(["6. Générique : Oui ou Non (défaut : Oui). Si Non, les postes seront pris en compte"]);
    worksheet.addRow(["7. Type : interne ou externe (défaut : interne)"]);
    worksheet.addRow(["8. Délai validation : nombre de jours (1 à 365, défaut : 7)"]);
    worksheet.addRow(["9. Postes : optionnel - noms de postes séparés par des virgules. Si un poste n'existe pas, il sera créé automatiquement"]);
    worksheet.addRow(["10. Supprimer ces instructions et la ligne d'exemple avant de remplir le fichier"]);

    // List existing postes
    worksheet.addRow([]);
    worksheet.addRow(["Postes disponibles :"]);
    postes.forEach(p => {
      worksheet.addRow([`  ${p.nom} (ID: ${p.id})`]);
    });
    if (postes.length === 0) {
      worksheet.addRow(["  (aucun poste existant)"]);
    }

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        'Content-Disposition': 'attachment; filename="template-formations.xlsx"',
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
