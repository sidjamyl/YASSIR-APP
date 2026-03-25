import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import validator from "validator";

// DELETE - Supprimer une catégorie
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  if (!validator.isInt(id, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant de la catégorie est invalide." }, { status: 400 });
  }

  const categorieId = parseInt(id, 10);

  try {
    const categorie = await prisma.categorie.findUnique({
      where: { id: categorieId },
    });

    if (!categorie) {
      return NextResponse.json({ error: "La catégorie demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    // Vérifier si la catégorie est utilisée par des utilisateurs
    const utilisateursCount = await prisma.utilisateur.count({
      where: { categorie_id: categorieId },
    });

    if (utilisateursCount > 0) {
      return NextResponse.json(
        { 
          error: `Impossible de supprimer cette catégorie car ${utilisateursCount} employé(s) y sont rattaché(s). Veuillez d'abord réaffecter ces employés à une autre catégorie.` 
        },
        { status: 400 }
      );
    }

    await prisma.categorie.delete({
      where: { id: categorieId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[API][categories][DELETE] Error:", error);
    return NextResponse.json(
      { error: "Impossible de supprimer la catégorie en raison d'une erreur technique." },
      { status: 500 }
    );
  }
}
