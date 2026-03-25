import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

// --- Schémas de validation Zod ---
const deleteAllFormationsAssigneesSchema = z.object({
  confirmation: z
    .string()
    .min(1, "La confirmation est requise")
    .refine((val) => val === "Je confirme la suppression de toutes les formations assignées", {
      message: "Confirmation invalide pour la suppression",
    }),
});

/**
 * @swagger
 * /api/formations-assignees/delete-all:
 *   delete:
 *     description: Supprimer toutes les formations assignées (opération dangereuse)
 *     tags:
 *       - Formations Assignées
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
 *                 example: "Je confirme la suppression de toutes les formations assignées"
 *                 description: Phrase de confirmation exacte pour autoriser la suppression
 *     responses:
 *       200:
 *         description: Toutes les formations assignées ont été supprimées
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Toutes les formations assignées ont été supprimées"
 *                 count:
 *                   type: integer
 *                   example: 25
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
    const validation = deleteAllFormationsAssigneesSchema.safeParse(body);
    
    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json({ 
        error: "Les données fournies ne sont pas valides. Veuillez saisir la phrase de confirmation exacte pour autoriser la suppression.", 
        details: validation.error.errors 
      }, { status: 400 });
    }

    const { confirmation } = validation.data;

    // Delete all formations assignées
    const deleteCount = await prisma.formationAssignee.deleteMany();

    return NextResponse.json({
      message: "Toutes les formations assignées ont été supprimées",
      count: deleteCount.count,
    });
  } catch (error) {
    console.error("Error deleting formations assignées:", error);
    return NextResponse.json({ error: "Impossible de supprimer les formations assignées en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
