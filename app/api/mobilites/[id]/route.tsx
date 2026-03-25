import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const mobiliteUpdateSchema = z.object({
  poste_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID poste doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10))
    .optional(),
  
  date_debut: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de début invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val))
    .optional(),
  
  date_fin: z
    .union([z.string(), z.null()])
    .refine((val) => val === null || validator.isISO8601(val), {
      message: "Format de date de fin invalide (ISO 8601 requis)",
    })
    .transform((val) => val === null ? null : new Date(val))
    .optional(),
  
  raison: z
    .enum(["mutation", "promotion", "retrogradation", "reconversion", "premier_poste"])
    .optional(),
});

/**
 * @swagger
 * /api/mobilites/{id}:
 *   get:
 *     description: Récupérer une mobilité spécifique
 *     tags:
 *       - Mobilités
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la mobilité
 *     responses:
 *       200:
 *         description: Détails de la mobilité
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 utilisateur_id:
 *                   type: integer
 *                   example: 1
 *                 poste_id:
 *                   type: integer
 *                   example: 2
 *                 date_debut:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-01-15T09:00:00Z"
 *                 date_fin:
 *                   type: string
 *                   format: date-time
 *                   nullable: true
 *                   example: "2023-12-31T09:00:00Z"
 *                 cachet_id:
 *                   type: integer
 *                   nullable: true
 *                   example: 1
 *                 poste:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 2
 *                     nom:
 *                       type: string
 *                       example: "Développeur Frontend"
 *                     description:
 *                       type: string
 *                       nullable: true
 *                       example: "Développement d'interfaces utilisateur"
 *                 utilisateur:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     nom:
 *                       type: string
 *                       example: "Dupont"
 *                     prenom:
 *                       type: string
 *                       example: "Jean"
 *       400:
 *         description: ID invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid ID"
 *       404:
 *         description: Mobilité non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Mobilité not found"
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal Server Error"
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la mobilité est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }

    const mobilite = await prisma.mobilite.findUnique({
      where: { id },
      include: {
        poste: true,
        utilisateur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            photo_url: true,
          },
        },
        cachet: true,
      },
    });

    if (!mobilite) {
      return NextResponse.json({ error: "La mobilité demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    return NextResponse.json(mobilite);
  } catch (error) {
    console.error("Error fetching mobilité:", error);
    return NextResponse.json({ error: "Impossible de récupérer les détails de la mobilité en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/mobilites/{id}:
 *   patch:
 *     description: Mettre à jour une mobilité existante
 *     tags:
 *       - Mobilités
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la mobilité à modifier
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               poste_id:
 *                 type: integer
 *                 example: 3
 *               date_debut:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-06-01T09:00:00Z"
 *               date_fin:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-12-31T09:00:00Z"
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Mobilité mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 utilisateur_id:
 *                   type: integer
 *                   example: 1
 *                 poste_id:
 *                   type: integer
 *                   example: 3
 *                 date_debut:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-06-01T09:00:00Z"
 *                 date_fin:
 *                   type: string
 *                   format: date-time
 *                   nullable: true
 *                   example: "2023-12-31T09:00:00Z"
 *                 cachet_id:
 *                   type: integer
 *                   nullable: true
 *       400:
 *         description: ID invalide ou données incorrectes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid ID"
 *       404:
 *         description: Mobilité ou poste non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Mobilité not found"
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal Server Error"
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la mobilité est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }

    const body = await request.json();
    
    // Validation Zod
    const parsed = mobiliteUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][mobilites][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { poste_id, date_debut, date_fin, raison } = parsed.data;

    // Verify mobilité exists
    const mobilite = await prisma.mobilite.findUnique({
      where: { id },
    });

    if (!mobilite) {
      return NextResponse.json({ error: "La mobilité demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    // Verify poste exists if provided
    if (poste_id) {
      const poste = await prisma.poste.findUnique({
        where: { id: poste_id },
      });
      
      if (!poste) {
        return NextResponse.json({ error: "Le poste sélectionné n'existe pas ou a été supprimé. Veuillez en choisir un autre." }, { status: 404 });
      }
    }

    // Update data
    const updateData: any = {};
    if (poste_id) updateData.poste_id = poste_id;
    if (date_debut) updateData.date_debut = date_debut;
    if (date_fin !== undefined) updateData.date_fin = date_fin;
    if (raison) updateData.raison = raison;

    const updatedMobilite = await prisma.mobilite.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updatedMobilite);
  } catch (error) {
    console.error("Error updating mobilité:", error);
    return NextResponse.json({ error: "Impossible de mettre à jour la mobilité en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/mobilites/{id}:
 *   delete:
 *     description: Supprimer une mobilité existante
 *     tags:
 *       - Mobilités
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la mobilité à supprimer
 *     responses:
 *       204:
 *         description: Mobilité supprimée avec succès
 *       400:
 *         description: ID invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid ID"
 *       404:
 *         description: Mobilité non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Mobilité not found"
 *       409:
 *         description: Mobilité utilisée par des formations, suppression impossible
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Cannot delete mobilité: it has associated formations"
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal Server Error"
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la mobilité est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }

    // Check if mobilité exists
    const mobilite = await prisma.mobilite.findUnique({
      where: { id },
    });

    if (!mobilite) {
      return NextResponse.json({ error: "La mobilité demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    // Check if mobilité has any assigned formations
    const formationsCount = await prisma.formationAssignee.count({
      where: { mobilite_id: id },
    });

    if (formationsCount > 0) {
      return NextResponse.json(
        { error: "Impossible de supprimer cette mobilité car elle possède des formations associées. Supprimez d'abord les formations liées avant de réessayer." },
        { status: 409 }
      );
    }

    // Delete the mobilité
    await prisma.mobilite.delete({
      where: { id },
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting mobilité:", error);
    return NextResponse.json({ error: "Impossible de supprimer la mobilité en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}
