import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

const seanceUpdateSchema = z.object({
  date: z.string().refine(val => validator.isISO8601(val), { message: "Format de date invalide" }).optional(),
  duree_heures: z.number().min(0.5).max(24).optional(),
  description: z.string().max(500).optional().nullable(),
});

/** PATCH – Modifier une séance */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; seanceId: string }> }
) {
  try {
    const { id, seanceId } = await context.params;
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(seanceId, { min: 1 })) {
      return NextResponse.json({ error: "IDs invalides" }, { status: 400 });
    }

    const seance = await prisma.seance.findFirst({
      where: { id: parseInt(seanceId, 10), session_id: parseInt(id, 10) },
    });
    if (!seance) {
      return NextResponse.json({ error: "Séance non trouvée" }, { status: 404 });
    }

    const body = await request.json();
    const validation = seanceUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Données invalides", details: validation.error.errors }, { status: 400 });
    }

    const updateData: any = {};
    if (validation.data.date) updateData.date = new Date(validation.data.date);
    if (validation.data.duree_heures !== undefined) updateData.duree_heures = validation.data.duree_heures;
    if (validation.data.description !== undefined) updateData.description = validation.data.description;

    const updated = await prisma.seance.update({
      where: { id: parseInt(seanceId, 10) },
      data: updateData,
      include: {
        presences: {
          include: { inscription: { include: { utilisateur: true } } },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating seance:", error);
    return NextResponse.json({ error: "Impossible de modifier la séance" }, { status: 500 });
  }
}

/** DELETE – Supprimer une séance (cascade deletes presences) */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; seanceId: string }> }
) {
  try {
    const { id, seanceId } = await context.params;
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(seanceId, { min: 1 })) {
      return NextResponse.json({ error: "IDs invalides" }, { status: 400 });
    }

    const seance = await prisma.seance.findFirst({
      where: { id: parseInt(seanceId, 10), session_id: parseInt(id, 10) },
    });
    if (!seance) {
      return NextResponse.json({ error: "Séance non trouvée" }, { status: 404 });
    }

    await prisma.seance.delete({ where: { id: parseInt(seanceId, 10) } });
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting seance:", error);
    return NextResponse.json({ error: "Impossible de supprimer la séance" }, { status: 500 });
  }
}
