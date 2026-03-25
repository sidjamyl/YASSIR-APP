import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

// Schema de validation pour créer une catégorie
const categorieCreateSchema = z.object({
  code: z
    .string()
    .min(1, "Le code est requis")
    .max(50, "Le code doit faire moins de 50 caractères")
    .toUpperCase(),
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(100, "Le nom doit faire moins de 100 caractères"),
  actif: z.boolean().optional().default(true),
});

// GET - Récupérer toutes les catégories actives
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("includeInactive") === "true";

    const categories = await prisma.categorie.findMany({
      where: includeInactive ? {} : { actif: true },
      orderBy: { nom: "asc" },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error("[API][categories][GET] Error:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer la liste des catégories en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}

// POST - Créer une nouvelle catégorie
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const parsed = categorieCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][categories][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Vérifier si le code existe déjà
    const existing = await prisma.categorie.findUnique({
      where: { code: parsed.data.code },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Une catégorie portant ce code existe déjà. Veuillez choisir un code différent." },
        { status: 409 }
      );
    }

    const categorie = await prisma.categorie.create({
      data: parsed.data,
    });

    return NextResponse.json(categorie, { status: 201 });
  } catch (error: any) {
    console.error("[API][categories][POST] Error:", error);
    return NextResponse.json(
      { error: "Impossible de créer la catégorie en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}
