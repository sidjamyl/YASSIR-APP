import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const formationUpdateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères")
    .optional(),

  description: z
    .string()
    .min(1, "La description est requise")
    .max(5000, "La description doit faire moins de 5000 caractères")
    .optional(),

  obligatoire: z.boolean().optional(),

  generique: z.boolean().optional(),

  type: z.enum(["interne", "externe"]).optional(),

  delai_validation: z
    .union([z.string(), z.number()])
    .optional()
    .refine((val) => {
      if (val === undefined) return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 365 });
    }, {
      message: "Le délai de validation doit être entre 1 et 365 jours",
    })
    .transform((val) => {
      if (val === undefined) return undefined;
      return typeof val === 'number' ? val : parseInt(val, 10);
    }),

  posteIds: z
    .array(z.number().int().positive())
    .optional()
    .default([]),
});

/**
 * @swagger
 * /api/formations/{id}:
 *   patch:
 *     description: Met à jour une formation existante
 *     tags:
 *       - Formations
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation à modifier
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nom:
 *                 type: string
 *               description:
 *                 type: string
 *               obligatoire:
 *                 type: boolean
 *               generique:
 *                 type: boolean
 *               type:
 *                 type: string
 *                 enum: [interne, externe]
 *               posteIds:
 *                 type: array
 *                 items:
 *                   type: integer
 *     responses:
 *       200:
 *         description: Formation mise à jour avec succès
 *       400:
 *         description: ID invalide ou données invalides
 *       500:
 *         description: Erreur serveur
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    // Validation de l'ID
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la formation est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }
    
    const body = await request.json();
    
    // Validation Zod
    const parsed = formationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][formations][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, description, obligatoire, generique, posteIds, type, delai_validation } = parsed.data;

    // Vérifier que la formation existe
    const existingFormation = await prisma.formation.findUnique({
      where: { id }
    });

    if (!existingFormation) {
      return NextResponse.json({ error: "La formation demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    // Mise à jour de la formation
    const formation = await prisma.formation.update({
      where: { id },
      data: {
        nom,
        description,
        obligatoire,
        generique,
        ...(type && { type }),
        ...(delai_validation !== undefined && { delai_validation }),
      }
    });
    
    // Supprimer toutes les associations de postes existantes
    await prisma.formationPoste.deleteMany({
      where: { formation_id: id }
    });
    
    // Si des postes sont spécifiés et que la formation n'est pas générique
    if (!generique && posteIds && posteIds.length > 0) {
      // Créer les nouvelles associations
      await prisma.formationPoste.createMany({
        data: posteIds.map((posteId: number) => ({
          formation_id: id,
          poste_id: posteId
        }))
      });
    }
    
    return NextResponse.json(formation);
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la formation:", error);
    return NextResponse.json({ error: "Impossible de mettre à jour la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/formations/{id}:
 *   get:
 *     description: Récupère les détails d'une formation spécifique
 *     tags:
 *       - Formations
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation
 *     responses:
 *       200:
 *         description: Détails de la formation
 *       400:
 *         description: ID invalide
 *       404:
 *         description: Formation non trouvée
 *       500:
 *         description: Erreur serveur
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la formation est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    const formation = await prisma.formation.findUnique({
      where: { id },
    });

    if (!formation) {
      return NextResponse.json({ error: "La formation demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    return NextResponse.json(formation);
  } catch (error) {
    console.error("Erreur lors de la récupération de la formation:", error);
    return NextResponse.json({ error: "Impossible de récupérer les détails de la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/formations/{id}:
 *   delete:
 *     description: Supprime une formation
 *     tags:
 *       - Formations
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation à supprimer
 *     responses:
 *       204:
 *         description: Formation supprimée avec succès
 *       400:
 *         description: ID invalide
 *       404:
 *         description: Formation non trouvée
 *       500:
 *         description: Erreur serveur
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la formation est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    // Vérifier que la formation existe
    const formation = await prisma.formation.findUnique({
      where: { id },
    });

    if (!formation) {
      return NextResponse.json({ error: "La formation demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    // Supprimer les formations assignées liées à cette formation
    await prisma.formationAssignee.deleteMany({
      where: { formation_id: id },
    });

    // Supprimer les associations avec les postes
    await prisma.formationPoste.deleteMany({
      where: { formation_id: id },
    });

    // Supprimer la formation
    await prisma.formation.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur lors de la suppression de la formation:", error);
    return NextResponse.json({ error: "Impossible de supprimer la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}