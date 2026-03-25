import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

interface Employee {
  nom: string;
  prenom: string;
  email: string;
  matricule: string;
  date_recrutement?: Date | string | null;
  droits_id?: number;
  poste?: string;
  manager?: string; // Email ou ID du manager
  siege?: string; // Siège social
  type?: string; // Manager ou Employé
  categorie?: string; // Catégorie (optionnel)
  date_naissance?: Date | string | null; // Date de naissance (optionnel)
  sexe?: string; // M ou F (optionnel)
}

// Helper function to check for duplicate users in database
async function checkForDuplicates(employee: Employee): Promise<{ isDuplicate: boolean, duplicateType: string[], existingUser?: any }> {
  const duplicateTypes: string[] = [];
  let existingUser = null;

  // Check for email duplicate
  const emailDuplicate = await prisma.utilisateur.findUnique({
    where: { email: employee.email },
    select: { id: true, nom: true, prenom: true, email: true, matricule: true }
  });
  
  if (emailDuplicate) {
    duplicateTypes.push('email');
    existingUser = emailDuplicate;
  }

  // Check for matricule duplicate
  const matriculeDuplicate = await prisma.utilisateur.findUnique({
    where: { matricule: employee.matricule.toString() },
    select: { id: true, nom: true, prenom: true, email: true, matricule: true }
  });
  
  if (matriculeDuplicate) {
    duplicateTypes.push('matricule');
    if (!existingUser) existingUser = matriculeDuplicate;
  }

  // Check for nom + prenom combination
  const nameDuplicate = await prisma.utilisateur.findFirst({
    where: {
      AND: [
        { nom: employee.nom },
        { prenom: employee.prenom }
      ]
    },
    select: { id: true, nom: true, prenom: true, email: true, matricule: true }
  });
  
  if (nameDuplicate) {
    duplicateTypes.push('nom_prenom');
    if (!existingUser) existingUser = nameDuplicate;
  }

  return {
    isDuplicate: duplicateTypes.length > 0,
    duplicateType: duplicateTypes,
    existingUser
  };
}

// Fonction utilitaire pour convertir une valeur de cellule en chaîne de caractères
const getCellValueAsString = (cellValue: any): string => {
  if (cellValue === null || cellValue === undefined) {
    return '';
  }
  
  if (typeof cellValue === 'string') {
    return cellValue.trim();
  }
  
  if (typeof cellValue === 'number') {
    return cellValue.toString().trim();
  }
  
  if (cellValue instanceof Date) {
    return cellValue.toISOString().split('T')[0]; // Format YYYY-MM-DD
  }
  
  // Pour les objets complexes d'ExcelJS (comme les formules)
  if (cellValue && typeof cellValue === 'object') {
    if (cellValue.text) {
      return cellValue.text.toString().trim();
    }
    if (cellValue.result !== undefined) {
      return cellValue.result.toString().trim();
    }
  }
  
  return String(cellValue).trim();
};

// Fonction utilitaire pour obtenir et valider une valeur de cellule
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

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ 
        error: "❌ Non autorisé", 
        details: ["Vous devez être connecté pour importer des employés"] 
      }, { status: 401 });
    }
    
    const isManager = session.user.droits_id === 3;
    
    // Vérifier si la requête est multipart/form-data
    if (!req.headers.get('content-type')?.includes('multipart/form-data')) {
      return NextResponse.json({ 
        error: "❌ Type de contenu invalide", 
        details: ["La requête doit être de type multipart/form-data pour l'upload de fichiers"] 
      }, { status: 400 });
    }

    // Récupérer les données du formulaire
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ 
        error: "❌ Aucun fichier fourni", 
        details: ["Veuillez sélectionner un fichier Excel à importer"] 
      }, { status: 400 });
    }
    
    // Vérifier si c'est bien un fichier Excel
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json({ 
        error: "❌ Type de fichier invalide", 
        details: [
          `Le fichier "${file.name}" n'est pas un fichier Excel valide`,
          "Formats acceptés : .xlsx ou .xls"
        ] 
      }, { status: 400 });
    }

    // Vérifier la taille du fichier (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        error: "❌ Fichier trop volumineux", 
        details: [
          `Le fichier fait ${Math.round(file.size / (1024 * 1024))}MB`,
          "Taille maximale autorisée : 10MB"
        ] 
      }, { status: 400 });
    }

    // Convertir le fichier en array buffer
    const arrayBuffer = await file.arrayBuffer();

    // Lire le fichier Excel avec ExcelJS
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);
    
    // Récupérer la première feuille de calcul
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      return NextResponse.json({ 
        error: "❌ Fichier Excel vide ou corrompu", 
        details: ["Aucune feuille de calcul trouvée dans le fichier Excel"] 
      }, { status: 400 });
    }
    
    // Vérifier que la feuille contient des données
    if (worksheet.rowCount <= 1) {
      return NextResponse.json({ 
        error: "❌ Fichier Excel sans données", 
        details: [
          "Le fichier doit contenir au moins :",
          "• Une ligne d'en-têtes (ligne 1)",
          "• Une ligne de données (ligne 2)",
          `Actuellement : ${worksheet.rowCount} ligne(s) détectée(s)`
        ]
      }, { status: 400 });
    }

    const employees: Employee[] = [];
    const errors: string[] = [];
    let processedRows = 0;

    // Traiter chaque ligne (en ignorant la ligne d'en-têtes)
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) {
        return; // Ignorer la ligne d'en-têtes
      }

      processedRows++;

      try {
        // Extraire les valeurs de chaque colonne avec gestion d'erreur individuelle
        const nomResult = getValidatedCellValue(row, 1, 'Nom', rowNumber);
        const prenomResult = getValidatedCellValue(row, 2, 'Prénom', rowNumber);
        const emailResult = getValidatedCellValue(row, 3, 'Email', rowNumber);
        const matriculeResult = getValidatedCellValue(row, 4, 'Matricule', rowNumber);
        const dateResult = getValidatedCellValue(row, 5, 'Date de recrutement', rowNumber);
        const posteResult = getValidatedCellValue(row, 6, 'Poste', rowNumber);
        const managerResult = getValidatedCellValue(row, 7, 'Manager', rowNumber);
        const siegeResult = getValidatedCellValue(row, 8, 'Siège', rowNumber);
        const typeResult = getValidatedCellValue(row, 9, 'Type', rowNumber);

        // New optional columns: Catégorie, Date de naissance, Sexe
        // For admins: columns 10, 11, 12 (after Type at 9)
        // For managers: columns 8, 9, 10 (Siege at 7, no Manager/Type)
        // But since parser always reads at fixed indices 7-9, the new cols are always at 10, 11, 12 for admin template
        // For manager template, the columns shift but we handle manager override below
        const categorieColIdx = isManager ? 8 : 10;
        const dateNaissanceColIdx = isManager ? 9 : 11;
        const sexeColIdx = isManager ? 10 : 12;
        const categorieResult = getValidatedCellValue(row, categorieColIdx, 'Catégorie', rowNumber);
        const dateNaissanceResult = getValidatedCellValue(row, dateNaissanceColIdx, 'Date de naissance', rowNumber);
        const sexeResult = getValidatedCellValue(row, sexeColIdx, 'Sexe', rowNumber);

        // Collecter les erreurs individuelles
        const cellErrors = [nomResult, prenomResult, emailResult, matriculeResult, dateResult, posteResult, managerResult, siegeResult, typeResult, categorieResult, dateNaissanceResult, sexeResult]
          .filter(result => result.error)
          .map(result => result.error!);

        if (cellErrors.length > 0) {
          errors.push(...cellErrors);
          return;
        }

        // Traitement spécial pour la date
        const cellValue = row.getCell(5).value;
        let formattedDate: Date | string | null = null;
        
        if (cellValue instanceof Date) {
          formattedDate = cellValue;
        } else if (typeof cellValue === 'number') {
          // Excel stocke les dates comme des nombres
          formattedDate = new Date(Math.floor((cellValue - 25569) * 86400 * 1000));
        } else if (typeof cellValue === 'string' && cellValue.trim() !== '') {
          formattedDate = cellValue.trim();
        }

        // Gérer automatiquement le Type si Manager connecté
        let finalType = typeResult.value || 'Employé';
        let finalManager = managerResult.value || undefined;

        if (isManager) {
          finalType = 'Employé';
          finalManager = undefined; // Sera auto-assigné côté serveur
        }

        // Parse date de naissance (optional)
        let formattedDateNaissance: Date | string | null = null;
        const dateNaissanceCellIdx = isManager ? dateNaissanceColIdx : dateNaissanceColIdx;
        const dateNaissanceCellValue = row.getCell(dateNaissanceCellIdx).value;
        if (dateNaissanceCellValue) {
          if (dateNaissanceCellValue instanceof Date) {
            formattedDateNaissance = dateNaissanceCellValue;
          } else if (typeof dateNaissanceCellValue === 'number') {
            formattedDateNaissance = new Date(Math.floor((dateNaissanceCellValue - 25569) * 86400 * 1000));
          } else if (typeof dateNaissanceCellValue === 'string' && dateNaissanceCellValue.trim() !== '') {
            formattedDateNaissance = dateNaissanceCellValue.trim();
          }
        }

        // Validate sexe (optional: M or F)
        const sexeValue = sexeResult.value ? sexeResult.value.toUpperCase().trim() : undefined;
        if (sexeValue && sexeValue !== 'M' && sexeValue !== 'F') {
          errors.push(`❌ Ligne ${rowNumber}: Sexe invalide - "${sexeResult.value}" (valeurs acceptées: M ou F)`);
          return;
        }

        // For manager template, override siege from column 7
        const siegeValue = isManager ? getValidatedCellValue(row, 7, 'Siège', rowNumber).value || 'Alger' : siegeResult.value || 'Alger';

        const employee: Employee = {
          nom: nomResult.value,
          prenom: prenomResult.value,
          email: emailResult.value,
          matricule: matriculeResult.value,
          date_recrutement: formattedDate,
          poste: posteResult.value,
          manager: finalManager,
          siege: siegeValue,
          type: finalType,
          categorie: categorieResult.value || undefined,
          date_naissance: formattedDateNaissance,
          sexe: sexeValue,
        };

        // Validation des champs obligatoires
        const missingFields: string[] = [];
        if (!employee.nom) missingFields.push('Nom');
        if (!employee.prenom) missingFields.push('Prénom');
        if (!employee.email) missingFields.push('Email');
        if (!employee.matricule) missingFields.push('Matricule');
        
        if (missingFields.length > 0) {
          errors.push(`❌ Ligne ${rowNumber}: Champs obligatoires manquants - ${missingFields.join(', ')}`);
          return;
        }

        // Validation du format d'email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(employee.email)) {
          errors.push(`❌ Ligne ${rowNumber}: Format d'email invalide - "${employee.email}"`);
          return;
        }

        // Validation du matricule
        if (employee.matricule.length < 3) {
          errors.push(`❌ Ligne ${rowNumber}: Matricule trop court - "${employee.matricule}" (minimum 3 caractères)`);
          return;
        }

        // Validation du type
        if (employee.type && !['Manager', 'Employé'].includes(employee.type)) {
          errors.push(`❌ Ligne ${rowNumber}: Type invalide - "${employee.type}" (valeurs acceptées: "Manager" ou "Employé")`);
          return;
        }

        // Validation du manager : Seulement si Admin ET si le champ est fourni
        if (!isManager && employee.manager) {
          const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.manager);
          const isNumericId = /^\d+$/.test(employee.manager);
          
          if (!isEmail && !isNumericId) {
            errors.push(`❌ Ligne ${rowNumber}: Manager invalide - "${employee.manager}" (doit être un email valide ou un ID numérique)`);
            return;
          }
        }

        // Validation du siège social
        if (employee.siege) {
          const validSieges = ['Oran', 'Alger', 'Constantine'];
          if (!validSieges.includes(employee.siege)) {
            errors.push(`❌ Ligne ${rowNumber}: Siège social invalide - "${employee.siege}" (valeurs acceptées: ${validSieges.join(', ')})`);
            return;
          }
        }

        employees.push(employee);

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(`❌ Ligne ${rowNumber}: Erreur générale de traitement - ${errorMessage}`);
        console.error(`❌ Erreur ligne ${rowNumber}:`, error);
      }
    });

    // Check for duplicates
    const duplicates: any[] = [];
    const validEmployees: Employee[] = [];

    for (const employee of employees) {
      try {
        const duplicateCheck = await checkForDuplicates(employee);
        
        if (duplicateCheck.isDuplicate) {
          duplicates.push({
            employee,
            existingUser: duplicateCheck.existingUser,
            duplicateType: duplicateCheck.duplicateType
          });
        } else {
          validEmployees.push(employee);
        }
      } catch (error) {
        console.error(`Erreur vérification doublon pour ${employee.email}:`, error);
        validEmployees.push(employee);
      }
    }

    if (errors.length > 0) {
      return NextResponse.json({ 
        error: `❌ ${errors.length} erreur(s) de format détectée(s)`, 
        details: errors,
        parsedRows: processedRows,
        totalErrors: errors.length,
        successfulRows: employees.length,
        duplicates,
        validEmployees,
        importContext: {
          isManager,
          willAutoAssignManager: isManager,
          managerId: isManager ? session.user.id : null
        },
        summary: {
          fileName: file.name,
          fileSize: `${Math.round(file.size / 1024)}KB`,
          totalRows: worksheet.rowCount,
          processedRows,
          validEmployees: validEmployees.length,
          duplicates: duplicates.length,
          errors: errors.length
        }
      }, { status: 400 });
    }

    return NextResponse.json({ 
      message: "✅ Fichier analysé avec succès", 
      employees: validEmployees,
      count: validEmployees.length,
      duplicates,
      duplicatesCount: duplicates.length,
      importContext: {
        isManager,
        willAutoAssignManager: isManager,
        managerId: isManager ? session.user.id : null,
        message: isManager ? `Tous les employés seront automatiquement assignés à vous (ID: ${session.user.id})` : undefined
      },
      summary: {
        fileName: file.name,
        fileSize: `${Math.round(file.size / 1024)}KB`,
        totalRows: worksheet.rowCount,
        processedRows,
        validEmployees: validEmployees.length,
        duplicates: duplicates.length
      }
    });

  } catch (error) {
    console.error("❌ Erreur lors de l'analyse du fichier Excel:", error);
    return NextResponse.json({ 
      error: "❌ Erreur fatale lors de l'analyse du fichier Excel",
      details: [
        "Une erreur inattendue s'est produite",
        `Détails : ${error instanceof Error ? error.message : String(error)}`
      ]
    }, { status: 500 });
  }
}

// Fonctions utilitaires pour la validation des dates (conservées pour compatibilité)
const isValidDate = (dateStr: string): boolean => {
  const regex = /^\d{4}-\d{2}-\d{2}$/;
  if (!regex.test(dateStr)) return false;
  
  const date = new Date(dateStr);
  return !isNaN(date.getTime());
};

const formatDateForPrisma = (excelDate: any): { valid: boolean, message?: string, formattedDate?: string } => {
  if (!excelDate) return { valid: false, message: "Date obligatoire" };
  
  try {
    let dateStr: string;
    
    if (typeof excelDate === 'number') {
      const jsDate = new Date(Math.round((excelDate - 25569) * 86400 * 1000));
      dateStr = jsDate.toISOString().split('T')[0];
    } else if (excelDate instanceof Date) {
      dateStr = excelDate.toISOString().split('T')[0];
    } else if (typeof excelDate === 'string') {
      dateStr = excelDate.trim();
    } else {
      return { valid: false, message: "Format de date non reconnu" };
    }
    
    if (!isValidDate(dateStr)) {
      return { valid: false, message: `Date invalide: ${dateStr}. Format attendu: YYYY-MM-DD` };
    }
    
    const formattedDate = `${dateStr}T00:00:00.000Z`;
    
    return { valid: true, formattedDate };
  } catch (error) {
    return { valid: false, message: "Erreur lors du traitement de la date" };
  }
};
