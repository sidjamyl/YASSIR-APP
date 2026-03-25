import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const endCurrentMobiliteSchema = z.object({
  userId: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID utilisateur doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
    
  date_fin: z
    .string()
    .optional()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "Format de date invalide (ISO 8601 requis)",
    }),
});

// Support pour les requêtes POST directes à /api/mobilites/end-current
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation du body avec Zod
    const validation = endCurrentMobiliteSchema.safeParse(body);
    
    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json({ 
        error: "Les données fournies ne sont pas valides. Vérifiez les informations saisies.", 
        details: validation.error.errors 
      }, { status: 400 });
    }

    const { userId, date_fin } = validation.data;

    // Vérifier que l'utilisateur existe
    const user = await prisma.utilisateur.findUnique({
      where: { id: Number(userId) },
    });

    if (!user) {
      return NextResponse.json({ error: "L'employé demandé n'existe pas ou a été supprimé." }, { status: 404 });
    }

    // Trouver la mobilité active pour cet utilisateur
    const activeMobilite = await prisma.mobilite.findFirst({
      where: {
        utilisateur_id: Number(userId),
        date_fin: null,
      },
    });

    if (!activeMobilite) {
      return NextResponse.json(
        { error: "Aucune mobilité active n'a été trouvée pour cet employé. Il n'a peut-être pas de poste actuellement assigné." },
        { status: 404 }
      );
    }

    // Mettre à jour la mobilité pour définir la date de fin
    const updatedMobilite = await prisma.mobilite.update({
      where: { id: activeMobilite.id },
      data: {
        date_fin: date_fin ? new Date(date_fin) : new Date(),
      },
    });

    return NextResponse.json(updatedMobilite);
  } catch (error) {
    console.error("Error in end-current route:", error);
    return NextResponse.json(
      { error: "Impossible de terminer la mobilité actuelle de l'employé. Veuillez réessayer.", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
