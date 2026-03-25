import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const posteCreateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères")
    .refine((val) => validator.isLength(val.trim(), { min: 1 }), {
      message: "Le nom ne peut pas être vide",
    }),
  
  description: z
    .string()
    .max(5000, "La description doit faire moins de 5000 caractères")
    .optional()
    .default("")
});

const posteUpdateSchema = posteCreateSchema.partial();

// GET – Récupérer tous les postes
export async function GET() {
  try {
    const postes = await prisma.poste.findMany();
    return NextResponse.json(postes);
  } catch (error) {
    console.error("Erreur lors de la récupération des postes:", error);
    return NextResponse.json({ error: "Impossible de récupérer la liste des postes en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

// POST – Créer un nouveau poste
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = posteCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][postes][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, description } = parsed.data;
    const poste = await prisma.poste.create({ data: { nom, description } });
    return NextResponse.json(poste);
  } catch (error) {
    console.error("[API][postes][POST] Erreur:", error);
    return NextResponse.json({ error: "Impossible de créer le poste en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

// PATCH – Mettre à jour un poste (avec params async)
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  
  // Validation de l'ID
  if (!validator.isInt(idStr, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant du poste est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
  }
  
  const id = parseInt(idStr);

  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = posteUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][postes][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, description } = parsed.data;
    const poste = await prisma.poste.update({
      where: { id },
      data: { nom, description },
    });
    return NextResponse.json(poste);
  } catch (error) {
    console.error("[API][postes][PATCH] Erreur:", error);
    return NextResponse.json({ error: "Impossible de modifier le poste en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
