import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/authOptions";

// --- Schémas de validation Zod ---
const utilisateurCreateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(100, "Le nom doit faire moins de 100 caractères")
    .refine((val) => validator.isAlpha(val.replace(/[\s'-]/g, ''), 'fr-FR'), {
      message: "Le nom ne doit contenir que des lettres, espaces, apostrophes et tirets",
    }),
  
  prenom: z
    .string()
    .min(1, "Le prénom est requis")
    .max(100, "Le prénom doit faire moins de 100 caractères")
    .refine((val) => validator.isAlpha(val.replace(/[\s'-]/g, ''), 'fr-FR'), {
      message: "Le prénom ne doit contenir que des lettres, espaces, apostrophes et tirets",
    }),
  
  email: z
    .string()
    .min(1, "L'email est requis")
    .refine((val) => validator.isEmail(val), {
      message: "Format d'email invalide",
    })
    .transform((val) => val.toLowerCase()),
  
  mot_de_passe: z
    .string()
    .min(8, "Le mot de passe doit faire au moins 8 caractères")
    .refine((val) => validator.isStrongPassword(val, {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 0
    }), {
      message: "Le mot de passe doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre",
    }),
  
  matricule: z
    .string()
    .min(1, "Le matricule est requis")
    .max(50, "Le matricule doit faire moins de 50 caractères")
    .refine((val) => validator.isAlphanumeric(val.replace(/[-_]/g, '')), {
      message: "Le matricule ne doit contenir que des lettres, chiffres, tirets et underscores",
    }),
  
  date_recrutement: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  droits_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID des droits doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  photo_url: z
    .string()
    .optional()
    .refine((val) => !val || validator.isURL(val), {
      message: "URL de photo invalide",
    }),
  
  actif: z.boolean().optional().default(true),

  date_naissance: z
    .string()
    .optional()
    .nullable()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "Format de date de naissance invalide (ISO 8601 requis)",
    })
    .transform((val) => val ? new Date(val) : null),

  sexe: z
    .string()
    .optional()
    .nullable()
    .refine((val) => !val || ["M", "F"].includes(val), {
      message: "Le sexe doit être 'M' ou 'F'",
    }),

  categorie_id: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .nullable()
    .transform((val) => {
      if (val === null || val === undefined || val === "") return null;
      const numVal = typeof val === 'number' ? val : parseInt(val.toString(), 10);
      if (isNaN(numVal) || numVal < 1) return null;
      return numVal;
    }),

  siege_id: z
    .union([z.string(), z.number()])
    .optional()
    .default(1)
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du siège doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  manager_id: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .nullable()
    .transform((val) => {
      // Si la valeur est null, undefined ou une chaîne vide, retourner undefined
      if (val === null || val === undefined || val === "") {
        return undefined;
      }
      // Sinon, convertir en nombre
      const numVal = typeof val === 'number' ? val : parseInt(val.toString(), 10);
      // Vérifier que c'est un nombre valide
      if (isNaN(numVal) || numVal < 1) {
        return undefined;
      }
      return numVal;
    })
    .refine((val) => {
      // Si la valeur est undefined, c'est valide (optionnel)
      if (val === undefined) return true;
      // Si la valeur existe, elle doit être un entier positif
      return Number.isInteger(val) && val > 0;
    }, {
      message: "L'ID du manager doit être un entier positif ou vide",
    }),

  manager_date_debut: z
    .string()
    .optional()
    .nullable()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "La date de début du manager doit être au format ISO 8601",
    })
    .transform((val) => (val ? new Date(val) : null)),

  role: z
    .enum(["utilisateur", "admin"])
    .optional(),
});


export async function GET(request: NextRequest) {
  try {
    // Vérifier l'authentification
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    // Récupérer les paramètres d'URL
    const url = new URL(request.url);
    const includeParam = url.searchParams.get("include") || "";
    const emailParam = url.searchParams.get("email");
    
    // Si un email est fourni, vérifier si l'utilisateur existe
    if (emailParam) {
      const utilisateur = await prisma.utilisateur.findUnique({
        where: { email: emailParam },
        select: {
          id: true,
          nom: true,
          prenom: true,
          email: true,
          actif: true,
          siege_id: true,
          siege: true,
        },
      });
      
      if (!utilisateur) {
        return NextResponse.json({ exists: false }, { status: 404 });
      }
      
      // Vérifier si le compte est actif
      if (!utilisateur.actif) {
        return NextResponse.json({ exists: true, active: false }, { status: 200 });
      }
      
      return NextResponse.json({ 
        exists: true, 
        active: true,
        user: {
          id: utilisateur.id,
          nom: utilisateur.nom,
          prenom: utilisateur.prenom,
          email: utilisateur.email
        }
      }, { status: 200 });
    }
    
    // Construire la requête en fonction du rôle de l'utilisateur
    let whereClause = {};
    const userDroitsId = session.user.droits_id;
    
    // Si l'utilisateur est un manager (droits_id = 3), filtrer pour ne voir que ses employés
    if (userDroitsId === 3) {
      whereClause = {
        OR: [
          { manager_id: parseInt(session.user.id) }, // Ses employés directs
          { id: parseInt(session.user.id) } // Lui-même
        ]
      };
    }
    // Les admins (droits_id = 1) voient tout le monde
    // Les employés (droits_id = 2) ne devraient normalement pas accéder à cette API
    
    // Récupérer les utilisateurs avec filtrage selon le rôle
    const utilisateurs = await prisma.utilisateur.findMany({
      where: whereClause,
      include: {
        manager: true,
        employes: true,
        droits: true,
        siege: true,
        categorie: true,
        mobilites: {
          include: { poste: true },
          orderBy: { date_debut: "desc" }
        }
      }
    });

    // GET /api/utilisateurs?manager_id=XX
    if (request.nextUrl.searchParams.has("manager_id")) {
      const managerId = parseInt(request.nextUrl.searchParams.get("manager_id")!);
      const employes = await prisma.utilisateur.findMany({
        where: { manager_id: managerId },
        include: { droits: true }
      });
      return NextResponse.json(employes);
    }

    return NextResponse.json(utilisateurs);
  } catch (error) {
    console.error("Error in utilisateurs API:", error);
    return NextResponse.json({ error: "Impossible de charger la liste des employés. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}


export async function POST(request: NextRequest) {
  try {
    // Vérifier l'authentification
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Vous devez être connecté pour créer un employé. Veuillez vous reconnecter." }, { status: 401 });
    }
    
    const body = await request.json();
    
    // Validation Zod
    const parsed = utilisateurCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][utilisateurs][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Validation échouée", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { 
      nom, 
      prenom, 
      email, 
      mot_de_passe, 
      photo_url, 
      matricule, 
      role, 
      date_recrutement, 
      droits_id,
      actif,
      siege_id,
      manager_id,
      manager_date_debut,
      date_naissance,
      sexe,
      categorie_id
    } = parsed.data;

    // Vérifications spécifiques selon le rôle de l'utilisateur connecté
    const currentUserDroitsId = session.user.droits_id;
    
    // Si l'utilisateur connecté est un manager (droits_id = 3)
    if (currentUserDroitsId === 3) {
      // Les managers ne peuvent créer que des employés (droits_id = 2)
      if (droits_id !== 2) {
        return NextResponse.json(
          { error: "En tant que manager, vous ne pouvez créer que des employés" },
          { status: 403 }
        );
      }
      
      // Les employés créés par un manager doivent lui être automatiquement affectés
      if (manager_id && parseInt(manager_id.toString()) !== parseInt(session.user.id)) {
        return NextResponse.json(
          { error: "En tant que manager, les employés que vous créez vous sont automatiquement affectés" },
          { status: 403 }
        );
      }
    }

    // Check if droits exists
    const droits = await prisma.droitAcces.findUnique({
      where: { id: droits_id },
    });

    if (!droits) {
      return NextResponse.json(
        { error: "Le type de compte sélectionné n'existe pas dans le système. Veuillez choisir un type valide (Administrateur, Employé ou Manager)." },
        { status: 404 }
      );
    }

    // Check if email is already used
    const existingUserByEmail = await prisma.utilisateur.findUnique({
      where: { email },
    });

    if (existingUserByEmail) {
      return NextResponse.json(
        { error: `L'adresse email "${email}" est déjà utilisée par un autre compte. Chaque employé doit avoir une adresse email unique.` },
        { status: 409 }
      );
    }

    // Check if matricule is already used
    const existingUserByMatricule = await prisma.utilisateur.findUnique({
      where: { matricule },
    });

    if (existingUserByMatricule) {
      return NextResponse.json(
        { error: `Le matricule "${matricule}" est déjà attribué à un autre employé. Chaque matricule doit être unique.` },
        { status: 409 }
      );
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(mot_de_passe, 10);

    const effectiveManagerId =
      currentUserDroitsId === 3 && droits_id === 2
        ? parseInt(session.user.id, 10)
        : manager_id;

    // Validation du manager_id selon le rôle
    // - droits_id = 1 (Admin) : pas de manager requis
    // - droits_id = 2 (Employé) : manager_id obligatoire
    // - droits_id = 3 (Manager) : manager_id optionnel (peut être un manager sans hiérarchie)
    if (droits_id === 2) {
      // Seuls les employés doivent obligatoirement avoir un manager
      if (!effectiveManagerId) {
        return NextResponse.json({ error: "Un manager doit être assigné à cet employé. Veuillez sélectionner un manager dans la liste." }, { status: 400 });
      }
      const manager = await prisma.utilisateur.findUnique({ where: { id: effectiveManagerId } });
      if (!manager || (manager.droits_id !== 3 && manager.droits_id !== 1)) {
        return NextResponse.json({ error: "Le manager sélectionné n'est pas valide. Veuillez choisir un utilisateur ayant le rôle de Manager ou Administrateur." }, { status: 400 });
      }
    } else if (droits_id === 3 && effectiveManagerId) {
      // Si un manager a un manager_id, vérifier qu'il existe et est valide
      const manager = await prisma.utilisateur.findUnique({ where: { id: effectiveManagerId } });
      if (!manager || (manager.droits_id !== 3 && manager.droits_id !== 1)) {
        return NextResponse.json({ error: "Le manager sélectionné n'est pas valide. Veuillez choisir un utilisateur ayant le rôle de Manager ou Administrateur." }, { status: 400 });
      }
    }

    const utilisateur = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.utilisateur.create({
        data: {
          nom,
          matricule,
          prenom,
          email,
          mot_de_passe: hashedPassword,
          photo_url,
          date_recrutement: new Date(date_recrutement),
          date_naissance: date_naissance || null,
          sexe: sexe || null,
          droits_id,
          actif,
          siege_id,
          manager_id: effectiveManagerId || null,
          categorie_id: categorie_id || null,
        },
      });

      if (effectiveManagerId) {
        await tx.managerHistory.create({
          data: {
            utilisateur_id: createdUser.id,
            manager_id: effectiveManagerId,
            date_debut: manager_date_debut ?? new Date(),
          },
        });
      }

      return tx.utilisateur.findUnique({
        where: { id: createdUser.id },
        include: {
          manager: true,
          employes: true,
          droits: true,
          siege: true,
          categorie: true,
          manager_history: {
            include: {
              manager: {
                select: {
                  id: true,
                  nom: true,
                  prenom: true,
                  email: true,
                },
              },
            },
            orderBy: [{ date_fin: "asc" }, { date_debut: "desc" }],
          },
        },
      });
    });

    return NextResponse.json(utilisateur, { status: 201 });
  } catch (error) {
    console.error("Error creating utilisateur:", error);
    return NextResponse.json({ error: "Impossible de créer l'employé en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}


