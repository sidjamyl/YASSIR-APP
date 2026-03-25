import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";

/**
 * GET - Récupère les postes associés à une formation
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  // Validation de l'ID avec Validator.js
  if (!validator.isInt(id, { min: 1 })) {
    console.error("ID formation invalide fourni:", id);
    return NextResponse.json(
      { error: "ID formation invalide" },
      { status: 400 }
    );
  }
  
  const formationId = parseInt(id);

  try {
    // Récupérer les postes liés à cette formation
    const formationPostes = await prisma.formationPoste.findMany({
      where: {
        formation_id: formationId,
      },
      include: {
        poste: true,
      },
    });

    return NextResponse.json(formationPostes);
  } catch (error) {
    console.error("Error fetching formation postes:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des postes associés à la formation" },
      { status: 500 }
    );
  }
}
