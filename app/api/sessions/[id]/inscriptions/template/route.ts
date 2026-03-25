import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";
import validator from "validator";
import { brandPalette, branding } from "@/lib/branding";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authSession = await getServerSession(authOptions);
  if (!authSession?.user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
  }

  const sessionId = parseInt(id, 10);

  try {
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        formation: {
          include: {
            postes: { include: { poste: true } },
          },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session non trouvée" }, { status: 404 });
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = branding.workbookCreator;
    workbook.lastModifiedBy = branding.workbookCreator;
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet('Inscriptions Template');

    const columns: Partial<ExcelJS.Column>[] = [
      { header: 'Matricule', key: 'matricule', width: 20 },
      { header: 'Statut inscription', key: 'statut_inscription', width: 22 },
      { header: 'Convertie en formation', key: 'convertie_en_formation', width: 25 },
      { header: 'Statut formation', key: 'statut_formation', width: 20 },
      { header: 'Validation manager', key: 'validation_manager', width: 22 },
      { header: 'Compétence acquise', key: 'competence_acquise', width: 22 },
      { header: 'Date inscription', key: 'date_inscription', width: 20 },
    ];

    worksheet.columns = columns;

    // Style the header row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: brandPalette.excelHeaderArgb },
    };
    headerRow.alignment = { horizontal: 'center' };

    // Sample data row
    worksheet.addRow({
      matricule: 'EMP001',
      statut_inscription: 'validee',
      convertie_en_formation: 'oui',
      statut_formation: 'completee',
      validation_manager: 'validee',
      competence_acquise: 'validee',
      date_inscription: '2025-01-15',
    });

    // Instructions
    worksheet.addRow([]);
    worksheet.addRow(["Instructions :"]);
    worksheet.addRow(["1. Ne pas modifier les en-têtes des colonnes"]);
    worksheet.addRow(["2. Matricule : obligatoire, doit correspondre à un employé existant et actif"]);
    worksheet.addRow(["3. Statut inscription : validee, rejetee, ou en_attente (défaut: validee)"]);
    worksheet.addRow(["4. Convertie en formation : oui ou non (défaut: oui)"]);
    worksheet.addRow(["5. Statut formation : non_faite, en_cours, ou completee (défaut: non_faite). Ignoré si 'Convertie en formation' = non"]);
    worksheet.addRow(["6. Validation manager : validee ou en_attente (défaut: en_attente). Ignoré si 'Convertie en formation' = non"]);
    worksheet.addRow(["7. Compétence acquise : validee ou en_attente (défaut: en_attente). Ignoré si 'Convertie en formation' = non"]);
    worksheet.addRow(["8. Date inscription : format YYYY-MM-DD (défaut: date du jour)"]);
    worksheet.addRow(["9. Supprimer ces instructions et la ligne d'exemple avant de remplir le fichier"]);
    worksheet.addRow([`10. Session : ${session.nom} (ID: ${session.id})`]);
    worksheet.addRow([`11. Formation : ${session.formation.nom} (${session.formation.generique ? 'générique' : 'spécifique'})`]);

    // Fetch compatible employees
    let employees;
    if (session.formation.generique) {
      employees = await prisma.utilisateur.findMany({
        where: { actif: true },
        select: { matricule: true, nom: true, prenom: true },
        orderBy: { matricule: 'asc' },
      });
    } else {
      const compatiblePosteIds = session.formation.postes.map(fp => fp.poste_id);
      employees = await prisma.utilisateur.findMany({
        where: {
          actif: true,
          mobilites: {
            some: {
              date_fin: null,
              poste_id: { in: compatiblePosteIds },
            },
          },
        },
        select: { matricule: true, nom: true, prenom: true },
        orderBy: { matricule: 'asc' },
      });
    }

    // List compatible employees
    worksheet.addRow([]);
    worksheet.addRow(["Employés compatibles :"]);
    if (employees.length === 0) {
      worksheet.addRow(["  (aucun employé compatible trouvé)"]);
    } else {
      employees.forEach(e => {
        worksheet.addRow([`  ${e.matricule} - ${e.prenom} ${e.nom}`]);
      });
    }

    // Set date format for date column
    worksheet.getColumn('date_inscription').numFmt = 'yyyy-mm-dd';

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      headers: {
        'Content-Disposition': `attachment; filename="template-inscriptions-session-${sessionId}.xlsx"`,
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });
  } catch (error) {
    console.error("[template] Erreur lors de la génération du template:", error);
    return NextResponse.json(
      { error: "Erreur lors de la génération du template", detail: (error as Error).message },
      { status: 500 }
    );
  }
}
