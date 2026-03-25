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
    // Create a new workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = branding.workbookCreator;
    workbook.lastModifiedBy = branding.workbookCreator;
    workbook.created = new Date();
    workbook.modified = new Date();
    
    // Add a worksheet
    const worksheet = workbook.addWorksheet('Employees Template');
    
    const columns: Partial<ExcelJS.Column>[] = [
      { header: 'Nom', key: 'nom', width: 20 },
      { header: 'Prénom', key: 'prenom', width: 20 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Matricule', key: 'matricule', width: 15 },
      { header: 'Date de recrutement', key: 'date_recrutement', width: 20 },
      { header: 'Poste', key: 'poste', width: 25 },
    ];
    
    // Ajouter la colonne Manager seulement pour les admins
    if (session.user.droits_id === 1) {
      columns.push({ header: 'Manager (email ou ID)', key: 'manager', width: 25 });
    }
    
    columns.push(
      { header: 'Siège Social', key: 'siege', width: 20 },
    );

    if (session.user.droits_id === 1) {
      columns.push({ header: 'Type (Manager/Employé)', key: 'type', width: 20 });
    }

    // New optional columns
    columns.push(
      { header: 'Catégorie', key: 'categorie', width: 20 },
      { header: 'Date de naissance', key: 'date_naissance', width: 20 },
      { header: 'Sexe', key: 'sexe', width: 10 },
    );
    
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
    
    const sampleRow: any = {
      nom: 'Doe',
      prenom: 'John',
      email: 'john.doe@example.com',
      matricule: '5555',
      date_recrutement: new Date(),
      poste: 'Développeur',
      siege: 'Alger',
      type: 'Employé',
      categorie: 'Cadre',
      date_naissance: '1990-05-15',
      sexe: 'M',
    };
    
    // Ajouter le champ manager seulement pour les admins
    if (session.user.droits_id === 1) {
      sampleRow.manager = branding.sampleManagerEmail;
    }
    
    worksheet.addRow(sampleRow);
    
    // Get all postes for the notes
    const [postes, categories] = await Promise.all([
      prisma.poste.findMany({
        select: { id: true, nom: true },
        orderBy: { nom: 'asc' }
      }),
      prisma.categorie.findMany({
        where: { actif: true },
        select: { id: true, nom: true, code: true },
        orderBy: { nom: 'asc' }
      }),
    ]);
    
    // Add a note at the bottom explaining the format
    worksheet.addRow([]);
    worksheet.addRow(["Instructions:"]);
    worksheet.addRow(["1. Ne pas modifier les en-têtes des colonnes"]);
    worksheet.addRow(["2. La date doit être au format YYYY-MM-DD (ex: 2023-01-15)"]);
    worksheet.addRow(["3. Le format attendu est .xlsx ou .xls"]);
    worksheet.addRow(["4. Le poste est optionnel, vous pouvez utiliser l'ID ou le nom du poste"]);
    
    // Instructions conditionnelles pour le champ Manager
    if (session.user.droits_id === 1) {
      worksheet.addRow(["5. Manager: Email ou ID du manager (obligatoire pour les Employés, optionnel pour les Managers)"]);
      worksheet.addRow(["   - Pour un Employé: Le manager DOIT avoir le rôle 'Manager' (pas Employé ni Admin)"]);
      worksheet.addRow(["   - Pour un Manager: Le champ est optionnel"]);
      worksheet.addRow(["6. Siège Social: Oran, Alger ou Constantine (défaut: 'Alger')"]);
      worksheet.addRow(["7. Type: 'Manager' ou 'Employé' (optionnel, défaut: 'Employé')"]);
      worksheet.addRow(["8. Catégorie: nom d'une catégorie existante ou nouvelle (optionnel, sera créée automatiquement si introuvable)"]);
      worksheet.addRow(["9. Date de naissance: format YYYY-MM-DD (optionnel)"]);
      worksheet.addRow(["10. Sexe: 'M' ou 'F' (optionnel)"]);
      worksheet.addRow(["11. Supprimer ces instructions avant de remplir le fichier"]);
    } else {
      // Instructions simplifiées pour les managers (pas d'accès au champ Manager)
      worksheet.addRow(["5. Siège Social: Oran, Alger ou Constantine (défaut: 'Alger')"]);
      worksheet.addRow(["6. Type: Sera automatiquement défini comme 'Employé'"]);
      worksheet.addRow(["7. Manager: Vous serez automatiquement défini comme manager des employés importés"]);
      worksheet.addRow(["8. Catégorie: nom d'une catégorie existante ou nouvelle (optionnel, sera créée automatiquement si introuvable)"]);
      worksheet.addRow(["9. Date de naissance: format YYYY-MM-DD (optionnel)"]);
      worksheet.addRow(["10. Sexe: 'M' ou 'F' (optionnel)"]);
      worksheet.addRow(["11. Supprimer ces instructions avant de remplir le fichier"]);
    }
    
    worksheet.addRow([]);
    worksheet.addRow(["Liste des postes disponibles:"]);
    postes.forEach(poste => {
      worksheet.addRow([poste.nom]);
    });
    worksheet.addRow(["Vous pouvez inclure des postes non-existants sur la plateforme, ils y seront ajoutés automatiquement"]);
    
    // List existing categories
    worksheet.addRow([]);
    worksheet.addRow(["Catégories disponibles:"]);
    if (categories.length > 0) {
      categories.forEach(cat => {
        worksheet.addRow([`  ${cat.nom} (code: ${cat.code})`]);
      });
    } else {
      worksheet.addRow(["  (aucune catégorie existante)"]);
    }
    worksheet.addRow(["Vous pouvez inclure des catégories non-existantes, elles seront créées automatiquement"]);
    
    // Set date format for the date_recrutement column
    worksheet.getColumn('date_recrutement').numFmt = 'yyyy-mm-dd';
    worksheet.getColumn('date_naissance').numFmt = 'yyyy-mm-dd';
    
    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();

    // Return as downloadable file
    return new NextResponse(buffer, {
      headers: {
        'Content-Disposition': 'attachment; filename="employees_template.xlsx"',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }
    });
  } catch (error) {
    console.error("❌ [template] Erreur lors de la génération du template:", error);
    return NextResponse.json(
      { error: "Failed to generate template", detail: (error as Error).message },
      { status: 500 }
    );
  }
}
