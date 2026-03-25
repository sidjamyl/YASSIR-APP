import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";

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
  
  const userId = parseInt(idStr);

  try {
    // Récupération des mobilités de l'utilisateur
    const mobilites = await prisma.mobilite.findMany({
      where: { utilisateur_id: userId },
      include: {
        poste: true,
        cachet: {
          include: {
            validateur: true
          }
        }
      },
      orderBy: [
        { date_debut: "desc" }
      ],
    });

    return NextResponse.json(mobilites);
  } catch (error) {
    console.error("Error fetching user mobilites:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les mobilités de l'employé en raison d'une erreur technique. Veuillez réessayer." },
      { status: 500 }
    );
  }
}
