import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

// --- Schémas de validation Zod ---
const deleteAllConfirmationSchema = z.object({
  confirmation: z
    .string()
    .min(1, "La confirmation est requise")
    .refine((val) => val === "Je confirme la suppression de toutes les formations", {
      message: "Confirmation invalide pour la suppression",
    }),
});

/**
 * @swagger
 * /api/formations/delete-all:
 *   delete:
 *     description: Supprimer toutes les formations (opération dangereuse)
 *     tags:
 *       - Formations
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - confirmation
 *             properties:
 *               confirmation:
 *                 type: string
 *                 example: "Je confirme la suppression de toutes les formations"
 *                 description: Phrase de confirmation exacte pour autoriser la suppression
 *     responses:
 *       200:
 *         description: Toutes les formations ont été supprimées
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Toutes les formations ont été supprimées"
 *                 count:
 *                   type: integer
 *                   example: 10
 *       400:
 *         description: Confirmation manquante ou invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Confirmation invalide pour la suppression"
 *       409:
 *         description: Impossible de supprimer les formations en raison de contraintes de référence
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Impossible de supprimer les formations : formations assignées existantes"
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
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation du body avec Zod
    const validation = deleteAllConfirmationSchema.safeParse(body);
    
    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json({ 
        error: "Les données fournies ne sont pas valides. Veuillez saisir la phrase de confirmation exacte pour autoriser la suppression.", 
        details: validation.error.errors 
      }, { status: 400 });
    }

    const { confirmation } = validation.data;

    // Check if there are any assigned formations
    const assignedFormationsCount = await prisma.formationAssignee.count();
    
    if (assignedFormationsCount > 0) {
      return NextResponse.json(
        { error: "Impossible de supprimer les formations : formations assignées existantes. Supprimez d'abord toutes les formations assignées." },
        { status: 409 }
      );
    }

    // Delete all formations
    const deleteCount = await prisma.formation.deleteMany();

    return NextResponse.json({
      message: "Toutes les formations ont été supprimées",
      count: deleteCount.count,
    });
  } catch (error) {
    console.error("Error deleting formations:", error);
    return NextResponse.json({ error: "Impossible de supprimer les formations en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
