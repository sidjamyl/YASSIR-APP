import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Définition du schéma Zod avec validator ---
const budgetSchema = z.object({
  annee: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 2000, max: 2100 });
    }, {
      message: "L'année doit être un entier valide entre 2000 et 2100",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),

  montant: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isFloat(strVal, { min: 0 });
    }, {
      message: "Le montant doit être un nombre positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseFloat(val)),
});

// --- GET : retourne tous les budgets ---
export async function GET(request: NextRequest) {
  try {
    const budgets = await prisma.budget.findMany({
      orderBy: { annee: "desc" },
    });
    return NextResponse.json(budgets);
  } catch (error) {
    console.error("[API][budgets][GET] Erreur:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer la liste des budgets en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}

// --- POST : crée ou met à jour un budget ---
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validation Zod
    const parsed = budgetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { annee, montant } = parsed.data;

    // Vérifie si l'année existe déjà
    const existing = await prisma.budget.findUnique({
      where: { annee },
    });

    let budget;
    if (existing) {
      budget = await prisma.budget.update({
        where: { annee },
        data: { montant },
      });
    } else {
      budget = await prisma.budget.create({
        data: { annee, montant },
      });
    }

    return NextResponse.json(budget);
  } catch (error) {
    console.error("[API][budgets][POST] Erreur:", error);
    return NextResponse.json(
      { error: "Impossible de créer ou mettre à jour le budget en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}