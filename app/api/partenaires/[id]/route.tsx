import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

const partenaireUpdateSchema = z.object({
  nom: z.string().min(1).max(200).optional(),
  type: z.enum(["entreprise", "particulier", "autre"]).optional(),
  description: z.string().max(5000).optional(),
  rc: z.string().max(100).optional(),
  nif: z.string().max(100).optional(),
  nis: z.string().max(100).optional(),
  rib: z.string().max(100).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!validator.isInt(id, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant du partenaire est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
    }

    const idNumber = parseInt(id, 10);

    const existingPartenaire = await prisma.partenaire.findUnique({
      where: { id: idNumber }
    });

    if (!existingPartenaire) {
      return NextResponse.json({ error: "Le partenaire demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }

    const body = await request.json();
    const parsed = partenaireUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, type, description, rc, nif, nis, rib } = parsed.data;

    const partenaire = await prisma.partenaire.update({
      where: { id: idNumber },
      data: {
        ...(nom !== undefined && { nom }),
        ...(type !== undefined && { type }),
        ...(description !== undefined && { description: description || null }),
        ...(rc !== undefined && { rc: rc || null }),
        ...(nif !== undefined && { nif: nif || null }),
        ...(nis !== undefined && { nis: nis || null }),
        ...(rib !== undefined && { rib: rib || null }),
      },
    });

    return NextResponse.json(partenaire);
  } catch (error) {
    console.error("[API][partenaires][PATCH] Erreur:", error);
    return NextResponse.json({ error: "Impossible de modifier le partenaire en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!validator.isInt(id, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant du partenaire est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
    }

    const idNumber = parseInt(id, 10);

    const existingPartenaire = await prisma.partenaire.findUnique({
      where: { id: idNumber }
    });

    if (!existingPartenaire) {
      return NextResponse.json({ error: "Le partenaire demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }

    await prisma.partenaire.delete({ where: { id: idNumber } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[API][partenaires][DELETE] Erreur:", error);
    return NextResponse.json({ error: "Impossible de supprimer le partenaire en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
