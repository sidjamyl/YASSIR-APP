import { NextRequest, NextResponse } from "next/server";
import ExcelJS from 'exceljs';
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

// Function to format dates for Prisma
const formatDateForPrisma = (dateValue: any): string => {
  // Return current date as ISO string if no value
  if (!dateValue) return new Date().toISOString();
  
  // If it's already a Date object, convert to ISO
  if (dateValue instanceof Date) return dateValue.toISOString();
  
  // If it's a string, check if it has time component
  if (typeof dateValue === 'string') {
    // If already has time component, return as is
    if (dateValue.includes('T')) return dateValue;
    // Add time component for date-only strings
    return `${dateValue}T00:00:00.000Z`;
  }
  
  // Handle Excel numeric dates
  if (typeof dateValue === 'number') {
    // Excel dates are stored as days since 1900-01-01
    const jsDate = new Date(Math.round((dateValue - 25569) * 86400 * 1000));
    return jsDate.toISOString();
  }
  
  // Fallback to current date
  return new Date().toISOString();
};

// Helper function to extract email string from various formats including hyperlinks
function extractEmailString(emailValue: any): string {
  if (!emailValue) return '';
  
  // If it's already a string, return it
  if (typeof emailValue === 'string') return emailValue.trim();
  
  // If it's an object with text property (Excel hyperlink format)
  if (typeof emailValue === 'object' && emailValue.text) {
    return emailValue.text.toString().trim();
  }
  
  // If it's an object with hyperlink, extract email from mailto:
  if (typeof emailValue === 'object' && emailValue.hyperlink) {
    const hyperlink = emailValue.hyperlink.toString();
    if (hyperlink.startsWith('mailto:')) {
      return hyperlink.replace('mailto:', '').trim();
    }
    // If it's a direct hyperlink to an email, return it
    if (hyperlink.includes('@')) {
      return hyperlink.trim();
    }
    return hyperlink.trim();
  }
  
  // Handle Excel rich text or formula results
  if (typeof emailValue === 'object' && emailValue.richText) {
    return emailValue.richText.map((part: any) => part.text).join('').trim();
  }
  
  // Handle Excel cell with result property
  if (typeof emailValue === 'object' && emailValue.result) {
    return emailValue.result.toString().trim();
  }
  
  // Fallback: convert to string and extract email if embedded in text
  const stringValue = String(emailValue).trim();
  
  // Try to extract email from text using regex
  const emailMatch = stringValue.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    return emailMatch[0];
  }
  
  return stringValue;
}

// Helper function to determine the role_id from text
function getDroitsId(roleText: string): number {
  if (!roleText) return 3; // Default to employee (droits_id: 3)
  
  const text = roleText.toLowerCase().trim();
  if (text === "employé") return 2;
  if (text === "manager") return 3;
  return 2; // Default: employee
}

// Helper function to find manager by email or ID
async function findManagerId(managerValue: string): Promise<{ id: number | null, error?: string }> {
  if (!managerValue) return { id: null };
  
  const trimmedValue = managerValue.trim();
  
  // Check if it's a numeric ID
  if (/^\d+$/.test(trimmedValue)) {
    const managerId = parseInt(trimmedValue);
    const manager = await prisma.utilisateur.findUnique({
      where: { id: managerId },
      select: { 
        id: true, 
        droits_id: true,
        nom: true,
        prenom: true,
        email: true
      }
    });
    
    if (!manager) {
      return { 
        id: null, 
        error: `Aucun utilisateur trouvé avec l'ID "${managerId}"` 
      };
    }
    
    // VALIDATION : Vérifier que c'est bien un Manager (droits_id = 3)
    if (manager.droits_id !== 3) {
      const roleNames: Record<number, string> = {
        1: "Administrateur",
        2: "Employé",
        3: "Manager",
        4: "Aucun manager"
      };
      const foundRole = roleNames[manager.droits_id || 4 ] || "Inconnu";
      return {
        id: null,
        error: `L'utilisateur "${manager.prenom} ${manager.nom}" (${manager.email}) est un ${foundRole}, pas un Manager. Veuillez spécifier un Manager valide.`
      };
    }

    return { id: managerId };
  }

  // Otherwise, treat it as an email
  const manager = await prisma.utilisateur.findUnique({
    where: { email: trimmedValue },
    select: {
      id: true,
      droits_id: true,
      nom: true,
      prenom: true,
      email: true
    }
  });

  if (!manager) {
    return {
      id: null,
      error: `Aucun utilisateur trouvé avec l'email "${trimmedValue}"`
    };
  }

  // VALIDATION : Vérifier que c'est bien un Manager (droits_id = 3)
  if (manager.droits_id !== 3) {
    const roleNames: Record<number, string> = {
      1: "Administrateur",
      2: "Employé",
      3: "Manager",
      4: "Aucun manager"
    };
    const foundRole = roleNames[manager.droits_id || 4] || "Inconnu";
    return { 
      id: null, 
      error: `L'utilisateur "${manager.prenom} ${manager.nom}" (${manager.email}) est un ${foundRole}, pas un Manager. Veuillez spécifier un Manager valide.` 
    };
  }
  
  return { id: manager.id };
}

// Helper function to check for duplicate users
async function checkForDuplicates(employee: any): Promise<{ isDuplicate: boolean, duplicateType: string[], existingUser?: any }> {
  const duplicateChecks = [];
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

// Helper function to map siege text to siege_id from database (case-insensitive)
async function findSiegeId(siegeText: string): Promise<number> {
  if (!siegeText) return 1; // Default to Oran (id: 1)
  
  const text = siegeText.toLowerCase().trim();
  
  // Try to find the siege by code or name (case-insensitive)
  const siege = await prisma.siege.findFirst({
    where: {
      OR: [
        { code: { equals: text } },
        { nom: { equals: text } }
      ],
      actif: true
    }
  });
  
  // Return found siege ID or default to 1 (Oran)
  return siege?.id || 1;
}

// Function to ensure required access rights exist in the database
async function ensureDroitsExist() {
  const requiredDroits = [
    { 
      id: 1, // Admin - tous les droits
      peut_voir_tous_les_passeports: true,
      peut_ajouter_formation: true,
      peut_valider_formations: true,
      peut_modifier_mobilite: true,
      peut_assigner_formation: true,
      peut_voir_stats_globale: true
    },
    { 
      id: 2, // Manager - droits intermédiaires
      peut_voir_tous_les_passeports: true,
      peut_ajouter_formation: true,
      peut_valider_formations: true,
      peut_modifier_mobilite: true,
      peut_assigner_formation: true,
      peut_voir_stats_globale: false
    },
    { 
      id: 3, // Employé - droits limités
      peut_voir_tous_les_passeports: false,
      peut_ajouter_formation: false,
      peut_valider_formations: false,
      peut_modifier_mobilite: false,
      peut_assigner_formation: false,
      peut_voir_stats_globale: false
    }
  ];

  // Check and create each required access right
  for (const droit of requiredDroits) {
    const existingDroit = await prisma.droitAcces.findUnique({
      where: { id: droit.id }
    });

    if (!existingDroit) {
      await prisma.droitAcces.create({
        data: droit
      });
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Vous n'avez pas les droits nécessaires pour effectuer cette action. Veuillez vous connecter avec un compte autorisé." }, { status: 401 });
    }

    const currentUserDroitsId = session.user.droits_id;
    const currentUserId = parseInt(session.user.id);
    const isManager = currentUserDroitsId === 3; // 3 = Manager

    // Ensure the required access rights exist before processing
    await ensureDroitsExist();
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: "Aucun fichier n'a été fourni. Veuillez sélectionner un fichier Excel à importer." }, { status: 400 });
    }
    
    const buffer = await file.arrayBuffer();
    
    // Use ExcelJS to parse the file
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    // Get the first worksheet
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return NextResponse.json({ error: "Le fichier ne contient aucune feuille de calcul exploitable. Vérifiez que le fichier Excel est correctement formaté." }, { status: 400 });
    }
    
    // Process the data from the worksheet
    const employees: any[] = [];
    const headerRow = worksheet.getRow(1).values as (string | undefined)[];
    
    // Create a mapping of column headers to indices
    const headers: Record<string, number> = {};
    headerRow.forEach((header, index) => {
      if (header) headers[header.toString()] = index;
    });
    
    // Parse each row starting from the second row
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // Skip header row
      
      const values = row.values as any[];

      let droitsId: number;
      let managerValue: string;

      if (isManager) {
        droitsId = 2; // Forcer Employé
        managerValue = ''; // Sera remplacé par l'ID du manager connecté plus tard
      } else {
        const typeValue = values[headers['Type (Manager/Employé)']] || 'Employé';
        droitsId = getDroitsId(typeValue);
        managerValue = extractEmailString(values[headers['Manager (email ou ID)']]) || '';
      }
      
      // Map column values to employee object fields
      const employee = {
        nom: values[headers['Nom']] || '',
        prenom: values[headers['Prénom']] || '',
        email: extractEmailString(values[headers['Email']]) || '',
        matricule: values[headers['Matricule']] || '',
        date_recrutement: values[headers['Date de recrutement']] || new Date(),
        droits_id: droitsId,
        mot_de_passe: values[headers['Mot de passe']] || values[headers['Matricule']] || '',
        actif: true,
        poste: values[headers['Poste']] || '',
        manager: managerValue,
        siege: values[headers['Siège Social']] || 'Alger',
        categorie: values[headers['Catégorie']] ? String(values[headers['Catégorie']]).trim() : '',
        date_naissance: values[headers['Date de naissance']] || null,
        sexe: values[headers['Sexe']] ? String(values[headers['Sexe']]).trim().toUpperCase() : '',
      };
      
      employees.push(employee);
    });

    // Process results
    const result = {
      total: employees.length,
      successful: 0,
      failed: 0,
      skipped: 0,
      errors: [] as Array<{ employee: any, error: string, duplicateInfo?: any }>,
      duplicates: [] as Array<{ employee: any, existingUser: any, duplicateType: string[] }>,
      autoCreated: {
        categories: [] as string[],
      }
    };
    
    // Process each employee
    for (const employee of employees) {
      try {
        // Check for duplicates first
        const duplicateCheck = await checkForDuplicates(employee);

        if (duplicateCheck.isDuplicate) {
          result.skipped++;
          result.duplicates.push({
            employee,
            existingUser: duplicateCheck.existingUser,
            duplicateType: duplicateCheck.duplicateType
          });
          
          // Create a detailed error message for duplicates
          const duplicateMessages = duplicateCheck.duplicateType.map(type => {
            const existingUser = duplicateCheck.existingUser;
            switch (type) {
              case 'email': 
                return `Email "${employee.email}" existe déjà (utilisé par: ${existingUser?.nom} ${existingUser?.prenom} - Matricule: ${existingUser?.matricule})`;
              case 'matricule': 
                return `Matricule "${employee.matricule}" existe déjà (utilisé par: ${existingUser?.nom} ${existingUser?.prenom} - Email: ${existingUser?.email})`;
              case 'nom_prenom': 
                return `Combinaison Nom/Prénom "${employee.nom} ${employee.prenom}" existe déjà (Matricule existant: ${existingUser?.matricule} - Email existant: ${existingUser?.email})`;
              default: 
                return `Doublon détecté (${type})`;
            }
          });
          
          const mainError = `Employé "${employee.nom} ${employee.prenom}" (${employee.email} - ${employee.matricule}) ignoré car il existe déjà`;
          const detailedError = `${mainError}. Conflits détectés: ${duplicateMessages.join(' | ')}`;
          
          result.errors.push({
            employee,
            error: detailedError,
            duplicateInfo: {
              existingUser: duplicateCheck.existingUser,
              duplicateType: duplicateCheck.duplicateType
            }
          });

          continue; // Skip this employee
        }

        if (employee.droits_id === 2) { // 2 = Employé
          if (!isManager && (!employee.manager || employee.manager.trim() === '')) {
            const errorMessage = `Employé "${employee.nom} ${employee.prenom}" (${employee.email}) : Le champ Manager est obligatoire pour les employés`;

            result.failed++;
            result.errors.push({
              employee,
              error: errorMessage
            });
            
            continue; // Skip this employee
          }
        }
        
        // Find or create poste
        let posteId = null;
        if (employee.poste) {
          const existingPoste = await prisma.poste.findFirst({
            where: { nom: { equals: employee.poste } }
          });
          
          if (existingPoste) {
            posteId = existingPoste.id;
          } else {
            const newPoste = await prisma.poste.create({
              data: { nom: employee.poste }
            });
            posteId = newPoste.id;
          }
        }
        
        let managerId: number | null = null;

        if (isManager) {
          managerId = currentUserId;
        } else {
          if (employee.manager) {
            const managerResult = await findManagerId(employee.manager);
            
            if (managerResult.error) {
              const errorMessage = `Employé "${employee.nom} ${employee.prenom}" (${employee.email}) : ${managerResult.error}`;

              result.failed++;
              result.errors.push({
                employee,
                error: errorMessage
              });
              
              continue; // Skip this employee
            }
            
            managerId = managerResult.id;
          }

          if (employee.droits_id === 2 && !managerId) {
            const errorMessage = `Employé "${employee.nom} ${employee.prenom}" (${employee.email}) : Manager invalide ou introuvable`;

            result.failed++;
            result.errors.push({
              employee,
              error: errorMessage
            });
            
            continue; // Skip this employee
          }
        }
        
        // Format the date correctly for Prisma
        const formattedDate = formatDateForPrisma(employee.date_recrutement);

        // Find the siege_id from the database
        const siegeId = await findSiegeId(employee.siege);

        // Resolve categorie (auto-create if not found, like postes)
        let categorieId: number | null = null;
        if (employee.categorie) {
          const existingCategorie = await prisma.categorie.findFirst({
            where: {
              OR: [
                { nom: { equals: employee.categorie } },
                { code: { equals: employee.categorie } }
              ]
            }
          });
          
          if (existingCategorie) {
            categorieId = existingCategorie.id;
          } else {
            // Auto-create the category
            const code = employee.categorie.toUpperCase().replace(/[^A-Z0-9]/g, '_').substring(0, 20);
            const newCategorie = await prisma.categorie.create({
              data: {
                nom: employee.categorie,
                code: code,
                actif: true,
              }
            });
            categorieId = newCategorie.id;
            if (!result.autoCreated.categories.includes(employee.categorie)) {
              result.autoCreated.categories.push(employee.categorie);
            }
          }
        }

        // Parse date_naissance
        let formattedDateNaissance: string | null = null;
        if (employee.date_naissance) {
          formattedDateNaissance = formatDateForPrisma(employee.date_naissance);
        }

        // Validate sexe
        let sexeValue: string | null = null;
        if (employee.sexe && (employee.sexe === 'M' || employee.sexe === 'F')) {
          sexeValue = employee.sexe;
        }
        
        // Create employee with properly formatted date and new fields
        const userData = {
          nom: employee.nom,
          prenom: employee.prenom,
          email: employee.email,
          matricule: employee.matricule.toString(),
          date_recrutement: formattedDate,
          droits_id: employee.droits_id,
          mot_de_passe: await bcrypt.hash(employee.mot_de_passe.toString() || employee.matricule.toString(), 10),
          actif: true,
          manager_id: managerId,
          siege_id: siegeId,
          categorie_id: categorieId,
          date_naissance: formattedDateNaissance,
          sexe: sexeValue,
        };

        await prisma.$transaction(async (tx) => {
          const user = await tx.utilisateur.create({
            data: userData
          });

          if (managerId) {
            await tx.managerHistory.create({
              data: {
                utilisateur_id: user.id,
                manager_id: managerId,
                date_debut: new Date(),
              },
            });
          }

          // Create mobility record if poste exists
          if (posteId) {
            await tx.mobilite.create({
              data: {
                utilisateur_id: user.id,
                poste_id: posteId,
                date_debut: new Date().toISOString(),
                raison: "premier_poste"
              }
            });
          }
        });

        result.successful++;
      } catch (error: any) {
        console.error(`Error creating employee: ${employee.email}`, error);
        result.failed++;
        
        let errorMessage = error.message || "Unknown error";
        
        if (error.code === 'P2003') {
          const meta = error.meta || {};
          const fieldName = meta.field_name || "";
          
          if (fieldName.includes('droits_id')) {
            errorMessage = `Le rôle (droits_id: ${employee.droits_id}) n'existe pas dans la base de données`;
          } else if (fieldName.includes('manager_id')) {
            errorMessage = `Manager invalide ou introuvable pour "${employee.nom} ${employee.prenom}"`;
          } else if (fieldName) {
            errorMessage = `Erreur de référence : le champ "${fieldName}" fait référence à un enregistrement qui n'existe pas. Vérifiez les données associées.`;
          } else {
            errorMessage = "Une référence vers un enregistrement lié est invalide. Vérifiez les données associées (manager, rôle, siège).";
          }
        } else if (error.code === 'P2002') {
          const target = Array.isArray(error.meta?.target) ? error.meta?.target.join(', ') : error.meta?.target;
          errorMessage = `Une valeur en doublon a été détectée sur le champ "${target}". Un employé avec cette valeur existe déjà dans la base de données.`;
        }
        
        result.errors.push({
          employee,
          error: errorMessage
        });
      }
    }

    const responseData = {
      ...result,
      message: `Importation terminée: ${result.successful} créés, ${result.failed} erreurs, ${result.skipped} doublons ignorés`,
      importedBy: isManager ? 'Manager' : 'Admin',
      autoAssignedManager: isManager ? currentUserId : null
    };

    // Determine appropriate HTTP status based on results
    if (result.successful === 0 && (result.failed > 0 || result.skipped > 0)) {
      if (result.failed > 0) {
        const duplicateDetails = result.duplicates.map(dup => 
          `"${dup.employee.nom} ${dup.employee.prenom}" (${dup.duplicateType.join(', ')})`
        ).join(', ');
        
        return NextResponse.json({
          ...responseData,
          error: `Aucun employé n'a pu être importé: ${result.failed} erreurs techniques, ${result.skipped} doublons détectés`,
          duplicateDetails: duplicateDetails
        }, { status: 400 });
      } else {
        const duplicatesList = result.duplicates.map(dup => {
          const conflictTypes = dup.duplicateType.map(type => {
            switch (type) {
              case 'email': return 'Email';
              case 'matricule': return 'Matricule';
              case 'nom_prenom': return 'Nom/Prénom';
              default: return type;
            }
          }).join(', ');
          
          return `"${dup.employee.nom} ${dup.employee.prenom}" (Conflits: ${conflictTypes})`;
        }).join(' | ');
        
        return NextResponse.json({
          ...responseData,
          error: `Aucun nouvel employé à importer: tous les ${result.skipped} employés existent déjà dans la base de données`,
          duplicateDetails: `Doublons détectés: ${duplicatesList}`
        }, { status: 400 });
      }
    }
    
    // Some or all employees were successfully created
    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Error processing import:", error);
    return NextResponse.json({ error: "Impossible de traiter le fichier d'importation en raison d'une erreur technique. Vérifiez le format du fichier et réessayez, ou contactez l'administrateur." }, { status: 500 });
  }
}
