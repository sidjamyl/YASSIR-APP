import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; inscriptionId: string }> }
) {
  try {
    const { id, inscriptionId } = await context.params;
    
    // Validation des IDs avec Validator.js
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(inscriptionId, { min: 1 })) {
      console.error("IDs invalides fournis:", { id, inscriptionId });
      return NextResponse.json(
        { error: "IDs invalides" },
        { status: 400 }
      );
    }
    
    const inscId = parseInt(inscriptionId, 10);

    const updated = await prisma.sessionInscription.update({
      where: { id: inscId },
      data: { rejetee: true },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Erreur lors du rejet de l'inscription :", error);
    return NextResponse.json(
      { error: "Erreur lors du rejet de l'inscription" },
      { status: 500 }
    );
  }
}
