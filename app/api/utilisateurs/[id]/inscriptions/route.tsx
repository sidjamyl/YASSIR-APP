import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// Cette route ne nécessite pas de schémas de validation Zod pour le POST
// car elle ne fait que récupérer les inscriptions d'un utilisateur

// Utilitaire pour extraire et valider l'ID utilisateur
async function extractUserId(
  context: { params: Promise<{ id: string }> }
): Promise<number> {
  const { id } = await context.params;
  
  // Validation avec Validator.js
  if (!validator.isInt(id, { min: 1 })) {
    console.error("ID utilisateur invalide fourni:", id);
    throw new Error("ID utilisateur invalide");
  }
  
  return parseInt(id, 10);
}

/**
 * GET – Récupère les inscriptions pour une session spécifique
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const userId = await extractUserId(context);

    const inscriptions = await prisma.sessionInscription.findMany({
      where: { utilisateur_id: userId },
      include: {
        session: {
          include: {
            formation: true, // Pour avoir la formation liée à la session
          },
        },
        utilisateur: {
          include: {
            mobilites: {
              where: { date_fin: null },
              include: { poste: true },
              orderBy: { date_debut: "desc" },
              take: 1,
            },
          },
        },
      },
    });

    return NextResponse.json(inscriptions);
  } catch (error) {
    console.error("Erreur GET inscriptions:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: error instanceof Error && error.message === "ID utilisateur invalide" ? 400 : 500 }
    );
  }
}

// Note: Cette route récupère les inscriptions d'un utilisateur spécifique
// Pour inscrire des utilisateurs à une session, utiliser /api/sessions/[id]/inscriptions
