import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const partenaireCreateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères")
    .refine((val) => validator.isLength(val.trim(), { min: 1 }), {
      message: "Le nom ne peut pas être vide",
    }),

  type: z
    .enum(["entreprise", "particulier","autre"])
    .refine((val) => ["entreprise", "particulier","autre"].includes(val), {
      message: "Type invalide",
    }),

  description: z
    .string()
    .max(5000, "La description doit faire moins de 5000 caractères")
    .optional(),

  rc: z.string().max(100, "Le RC doit faire moins de 100 caractères").optional(),
  nif: z.string().max(100, "Le NIF doit faire moins de 100 caractères").optional(),
  nis: z.string().max(100, "Le NIS doit faire moins de 100 caractères").optional(),
  rib: z.string().max(100, "Le RIB doit faire moins de 100 caractères").optional(),
});

export async function GET() {
  const partenaires = await prisma.partenaire.findMany({
    include: {
      sessions: true,
    },
  });
  return NextResponse.json(partenaires);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = partenaireCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][partenaires][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, type, description, rc, nif, nis, rib } = parsed.data;

    const partenaire = await prisma.partenaire.create({
      data: {
        nom,
        type,
        description: description || null,
        rc: rc || null,
        nif: nif || null,
        nis: nis || null,
        rib: rib || null,
      },
    });

    return NextResponse.json(partenaire, { status: 201 });
  } catch (error) {
    console.error("[API][partenaires][POST] Erreur:", error);
    return NextResponse.json({ error: "Impossible de créer le partenaire en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
