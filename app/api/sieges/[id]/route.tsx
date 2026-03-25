import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import validator from "validator";

// DELETE - Supprimer un siège
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant du siège est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
  }

  const siegeId = parseInt(id, 10);

  try {
    // Vérifier si le siège existe
    const siege = await prisma.siege.findUnique({
      where: { id: siegeId },
    });

    if (!siege) {
      return NextResponse.json({ error: "Le siège demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }

    // Vérifier si le siège est utilisé par des utilisateurs
    const utilisateursCount = await prisma.utilisateur.count({
      where: { siege_id: siegeId },
    });

    if (utilisateursCount > 0) {
      return NextResponse.json(
        { 
          error: `Impossible de supprimer ce siège car ${utilisateursCount} employé(s) y sont rattaché(s). Veuillez d'abord réaffecter ces employés à un autre siège.` 
        },
        { status: 400 }
      );
    }

    // Vérifier si le siège est utilisé par des sessions
    const sessionsCount = await prisma.session.count({
      where: { siege_id: siegeId },
    });

    if (sessionsCount > 0) {
      return NextResponse.json(
        { 
          error: `Impossible de supprimer ce siège car ${sessionsCount} session(s) y sont rattachée(s). Veuillez d'abord réaffecter ou supprimer ces sessions.` 
        },
        { status: 400 }
      );
    }

    // Supprimer le siège
    await prisma.siege.delete({
      where: { id: siegeId },
    });

    return NextResponse.json({ message: "Siège supprimé avec succès" });
  } catch (error: any) {
    console.error("[API][sieges][DELETE] Error:", error);
    return NextResponse.json(
      { error: "Impossible de supprimer le siège en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}
