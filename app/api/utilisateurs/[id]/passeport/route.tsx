import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";

/**
 * GET /api/utilisateurs/{id}/passeport
 * Récupère le "passeport" utilisateur avec ses mobilités et formations assignées
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  
  // Validation de l'ID avec Validator.js
  if (!validator.isInt(idStr, { min: 1 })) {
    console.error("ID utilisateur invalide fourni:", idStr);
    return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
  }
  
  const userId = parseInt(idStr, 10);

  try {
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: userId },
    });

    if (!utilisateur) {
      return NextResponse.json({ error: "L'employé demandé n'existe pas ou a été supprimé." }, { status: 404 });
    }

    const mobilites = await prisma.mobilite.findMany({
      where: { utilisateur_id: userId },
      include: {
        poste: true,
        cachet: true,
        formations_assignees: {
          include: { formation: true },
        },
      },
      orderBy: { date_debut: "desc" },
    });

    return NextResponse.json({
      utilisateur: {
        id: utilisateur.id,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        photo_url: utilisateur.photo_url,
        date_recrutement: utilisateur.date_recrutement,
      },
      mobilites,
    });
  } catch (error) {
    console.error("Error fetching user passport:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer le passeport de l'employé en raison d'une erreur technique. Veuillez réessayer." },
      { status: 500 }
    );
  }
}
