import prisma from "@/lib/prisma";
import { Prisma } from "@/prisma/generated/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";
import bcrypt from "bcryptjs";


// --- Schémas de validation Zod ---
const utilisateurUpdateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(100, "Le nom doit faire moins de 100 caractères")
    .optional(),
  
  prenom: z
    .string()
    .min(1, "Le prénom est requis")
    .max(100, "Le prénom doit faire moins de 100 caractères")
    .optional(),
  
  email: z
    .string()
    .refine((val) => validator.isEmail(val), {
      message: "Format d'email invalide",
    })
    .transform((val) => val.toLowerCase())
    .optional(),

  mot_de_passe: z
    .string()
    .min(8, "Le mot de passe doit faire au moins 8 caractères")
    .optional(),

  matricule: z
    .string()
    .min(1, "Le matricule est requis")
    .max(50, "Le matricule doit faire moins de 50 caractères")
    .optional(),
  
  date_recrutement: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val))
    .optional(),
  
  droits_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID des droits doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10))
    .optional(),
  
  photo_url: z
    .string()
    .refine((val) => !val || validator.isURL(val), {
      message: "URL de photo invalide",
    })
    .optional(),
  
  actif: z.boolean().optional(),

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
    .refine((val) => {
      if (val === undefined) return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du siège doit être un entier positif",
    })
    .transform((val) => {
      if (val === undefined) return undefined;
      return typeof val === 'number' ? val : parseInt(val, 10);
    }),
  
  manager_id: z
    .union([z.string(), z.number(), z.null()])
    .refine((val) => {
      if (val === null || val === "" || val === undefined) return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du manager doit être un entier positif",
    })
    .transform((val) => {
      if (val === null || val === "" || val === undefined) return null;
      return typeof val === 'number' ? val : parseInt(val, 10);
    })
    .optional(),

  manager_date_debut: z
    .string()
    .optional()
    .nullable()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "La date de début du manager doit être au format ISO 8601",
    })
    .transform((val) => (val ? new Date(val) : null)),
});

const managerHistoryOrderBy = [{ date_fin: "asc" as const }, { date_debut: "desc" as const }];

const utilisateurDetailInclude = Prisma.validator<Prisma.UtilisateurInclude>()({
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
    orderBy: managerHistoryOrderBy,
  },
  mobilites: {
    include: { poste: true },
    orderBy: { date_debut: "desc" as const },
  },
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = parseInt(id, 10);

  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
  }

  try {
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: userId },
      include: utilisateurDetailInclude,
    });

    if (!utilisateur) {
      return NextResponse.json({ error: "L'employé demandé n'existe pas ou a été supprimé." }, { status: 404 });
    }

    return NextResponse.json(utilisateur);
  } catch (error) {
    console.error("[API][GET] Error fetching utilisateur:", error);
    return NextResponse.json({ error: "Impossible de charger les informations de l'employé. Veuillez réessayer." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
  }
  
  const userId = parseInt(id, 10);

  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = utilisateurUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][utilisateurs][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existingUser = await prisma.utilisateur.findUnique({ where: { id: userId } });
    if (!existingUser) {
      return NextResponse.json({ error: "L'employé que vous essayez de modifier n'existe plus. Il a peut-être été supprimé entre-temps." }, { status: 404 });
    }

    const { manager_date_debut, ...updateData } = parsed.data;

    // Si le mot de passe est fourni, le hacher avant de le stocker
    if (updateData.mot_de_passe) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(updateData.mot_de_passe, salt);
      updateData.mot_de_passe = hashedPassword;
    }

    const managerProvided = Object.prototype.hasOwnProperty.call(parsed.data, "manager_id");
    const nextManagerId = managerProvided
      ? (updateData.manager_id ?? null)
      : existingUser.manager_id;

    if (managerProvided && nextManagerId !== null) {
      if (nextManagerId === userId) {
        return NextResponse.json(
          { error: "Un employé ne peut pas être son propre manager." },
          { status: 400 }
        );
      }

      const manager = await prisma.utilisateur.findUnique({ where: { id: nextManagerId } });
      if (!manager || (manager.droits_id !== 3 && manager.droits_id !== 1)) {
        return NextResponse.json(
          {
            error:
              "Le manager sélectionné n'est pas valide. Veuillez choisir un utilisateur ayant le rôle de Manager ou Administrateur.",
          },
          { status: 400 }
        );
      }
    }

    const updatedUser = await prisma.$transaction(async (tx) => {
      const openManagerHistory = await tx.managerHistory.findFirst({
        where: {
          utilisateur_id: userId,
          date_fin: null,
        },
        orderBy: {
          date_debut: "desc",
        },
      });
      const managerChanged = managerProvided && nextManagerId !== existingUser.manager_id;

      if (managerChanged) {
        if (openManagerHistory) {
          await tx.managerHistory.update({
            where: { id: openManagerHistory.id },
            data: {
              date_fin: nextManagerId !== null ? manager_date_debut ?? new Date() : new Date(),
            },
          });
        }

        if (nextManagerId !== null) {
          await tx.managerHistory.create({
            data: {
              utilisateur_id: userId,
              manager_id: nextManagerId,
              date_debut: manager_date_debut ?? new Date(),
            },
          });
        }
      } else if (managerProvided && nextManagerId !== null && manager_date_debut) {
        if (openManagerHistory) {
          await tx.managerHistory.update({
            where: { id: openManagerHistory.id },
            data: {
              date_debut: manager_date_debut,
            },
          });
        } else {
          await tx.managerHistory.create({
            data: {
              utilisateur_id: userId,
              manager_id: nextManagerId,
              date_debut: manager_date_debut,
            },
          });
        }
      }

      return tx.utilisateur.update({
        where: { id: userId },
        data: updateData,
        include: utilisateurDetailInclude,
      });
    });

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    console.error("Error updating user:", error);
    const msg = (error.message || "").toLowerCase();
    if (msg.includes("unique constraint") || msg.includes("uniquekey")) {
      if (msg.includes("matricule")) {
        return NextResponse.json({ error: "Ce matricule est déjà attribué à un autre employé. Veuillez en choisir un différent." }, { status: 409 });
      }
      if (msg.includes("email")) {
        return NextResponse.json({ error: "Cette adresse email est déjà utilisée par un autre compte. Veuillez en saisir une différente." }, { status: 409 });
      }
    }
    return NextResponse.json(
      { error: "Impossible de mettre à jour les informations de l'employé. Veuillez réessayer ou contacter votre administrateur." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const userId = parseInt(id, 10);
  if (isNaN(userId)) {
    return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
  }

  try {
    const existingUser = await prisma.utilisateur.findUnique({ where: { id: userId } });
    if (!existingUser) {
      return NextResponse.json({ error: "L'employé que vous essayez de supprimer n'existe plus. Il a peut-être déjà été supprimé." }, { status: 404 });
    }

    // Suppression récursive dans une transaction atomique
    await prisma.$transaction(async (tx) => {
      // 1. Supprimer les inscriptions aux sessions
      await tx.sessionInscription.deleteMany({ where: { utilisateur_id: userId } });

      // 2. Supprimer les formations assignées
      await tx.formationAssignee.deleteMany({ where: { utilisateur_id: userId } });

      // 3. Récupérer les mobilités pour détacher les cachets de validation
      const mobilites = await tx.mobilite.findMany({
        where: { utilisateur_id: userId },
        select: { id: true, cachet_id: true },
      });

      // 4. Détacher les cachets des mobilités avant suppression
      for (const mob of mobilites) {
        if (mob.cachet_id) {
          await tx.mobilite.update({
            where: { id: mob.id },
            data: { cachet_id: null },
          });
        }
      }

      // 5. Supprimer les cachets de validation créés par cet utilisateur
      await tx.cachetValidation.deleteMany({ where: { valide_par: userId } });

      // 6. Supprimer les mobilités
      await tx.mobilite.deleteMany({ where: { utilisateur_id: userId } });

      // 7. Détacher les employés qui ont cet utilisateur comme manager
      await tx.managerHistory.updateMany({
        where: {
          manager_id: userId,
          date_fin: null,
        },
        data: {
          date_fin: new Date(),
        },
      });

      await tx.utilisateur.updateMany({
        where: { manager_id: userId },
        data: { manager_id: null },
      });

      // 8. Supprimer l'utilisateur
      await tx.utilisateur.delete({ where: { id: userId } });
    });

    return NextResponse.json({ message: "Utilisateur supprimé avec succès" });
  } catch (error) {
    console.error("Error deleting user:", error);
    return NextResponse.json({ error: "Erreur interne du serveur" }, { status: 500 });
  }
}
