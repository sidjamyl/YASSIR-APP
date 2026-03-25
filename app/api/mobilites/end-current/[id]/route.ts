import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const endCurrentMobiliteByIdSchema = z.object({
  date_fin: z
    .string()
    .optional()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "Format de date invalide (ISO 8601 requis)",
    }),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    
    // Validation de l'ID avec Validator.js
    if (!validator.isInt(idStr, { min: 1 })) {
      console.error("ID utilisateur invalide fourni:", idStr);
      return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    // Validation du body avec Zod
    const body = await request.json();
    const validation = endCurrentMobiliteByIdSchema.safeParse(body);
    
    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json({ 
        error: "Les données fournies ne sont pas valides. Vérifiez les informations saisies.", 
        details: validation.error.errors 
      }, { status: 400 });
    }

    const { date_fin } = validation.data;

    // Vérifie que l'utilisateur existe
    const user = await prisma.utilisateur.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: "L'employé demandé n'existe pas ou a été supprimé." }, { status: 404 });
    }

    // Trouver la mobilité active
    const activeMobilite = await prisma.mobilite.findFirst({
      where: {
        utilisateur_id: id,
        date_fin: null,
      },
    });

    if (!activeMobilite) {
      return NextResponse.json(
        { error: "Aucune mobilité active n'a été trouvée pour cet employé. Il n'a peut-être pas de poste actuellement assigné." },
        { status: 404 }
      );
    }

    // Met à jour la mobilité avec la date de fin
    const updatedMobilite = await prisma.mobilite.update({
      where: { id: activeMobilite.id },
      data: {
        date_fin: date_fin ? new Date(date_fin) : new Date(),
      },
    });

    return NextResponse.json(updatedMobilite);
  } catch (error) {
    console.error("Error ending current mobility:", error);
    return NextResponse.json(
      {
        error: "Impossible de terminer la mobilité actuelle de l'employé. Veuillez réessayer.",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
