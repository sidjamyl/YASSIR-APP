import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";

/**
 * @swagger
 * /api/formations/{id}/sessions:
 *   get:
 *     description: Récupérer toutes les sessions pour une formation donnée
 *     tags:
 *       - Formations
 *       - Sessions
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation
 *     responses:
 *       200:
 *         description: Liste des sessions de la formation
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
    
    // Validation de l'ID avec Validator.js
    if (!validator.isInt(idStr, { min: 1 })) {
      console.error("ID formation invalide fourni:", idStr);
      return NextResponse.json(
        { error: "ID formation invalide" },
        { status: 400 }
      );
    }
    
    const id = parseInt(idStr);

    // Vérifier que la formation existe
    const formation = await prisma.formation.findUnique({
      where: { id },
    });

    if (!formation) {
      return NextResponse.json(
        { error: "Formation non trouvée" },
        { status: 404 }
      );
    }

    // Récupérer toutes les sessions de cette formation avec leurs inscriptions
    const sessions = await prisma.session.findMany({
      where: {
        formation_id: id,
      },
      include: {
        inscriptions: {
          include: {
            utilisateur: true,
          },
        },
      },
      orderBy: {
        date_debut: 'asc',
      },
    });

    return NextResponse.json(sessions);
  } catch (error) {
    console.error("Error fetching formation sessions:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des sessions" },
      { status: 500 }
    );
  }
}