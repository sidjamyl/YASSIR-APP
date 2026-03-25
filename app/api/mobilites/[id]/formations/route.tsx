import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import validator from "validator";


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;

  try {
    // Validation de l'ID avec Validator.js
    if (!validator.isInt(idStr, { min: 1 })) {
      console.error("ID mobilité invalide fourni:", idStr);
      return NextResponse.json({ error: "L'identifiant de la mobilité est invalide." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    // Verify mobilité exists
    const mobilite = await prisma.mobilite.findUnique({
      where: { id },
    });

    if (!mobilite) {
      return NextResponse.json(
        { error: "La mobilité demandée n'existe pas ou a été supprimée." },
        { status: 404 }
      );
    }

    // Get all formations assignées for this mobilité
    const formationsAssignees = await prisma.formationAssignee.findMany({
      where: {
        mobilite_id: id,
      },
      include: {
        formation: true,
        utilisateur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            photo_url: true
          }
        },
      },
    });

    return NextResponse.json(formationsAssignees);
  } catch (error) {
    console.error("Error fetching mobilité formations:", error);
    return NextResponse.json({ error: "Impossible de récupérer les formations de cette mobilité en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}
