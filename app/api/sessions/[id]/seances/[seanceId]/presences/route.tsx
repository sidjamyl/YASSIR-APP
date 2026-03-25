import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

const presencesUpdateSchema = z.object({
  presences: z.array(z.object({
    inscription_id: z.number().int().positive(),
    present: z.boolean(),
  })),
});

/** GET – Liste des présences d'une séance */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string; seanceId: string }> }
) {
  try {
    const { id, seanceId } = await context.params;
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(seanceId, { min: 1 })) {
      return NextResponse.json({ error: "IDs invalides" }, { status: 400 });
    }

    const presences = await prisma.presence.findMany({
      where: { seance_id: parseInt(seanceId, 10) },
      include: {
        inscription: { include: { utilisateur: true } },
        seance: true,
      },
    });

    return NextResponse.json(presences);
  } catch (error) {
    console.error("Error fetching presences:", error);
    return NextResponse.json({ error: "Impossible de récupérer les présences" }, { status: 500 });
  }
}

/** PATCH – Mettre à jour les présences en batch */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; seanceId: string }> }
) {
  try {
    const { id, seanceId } = await context.params;
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(seanceId, { min: 1 })) {
      return NextResponse.json({ error: "IDs invalides" }, { status: 400 });
    }

    const seanceIdNum = parseInt(seanceId, 10);

    const seance = await prisma.seance.findFirst({
      where: { id: seanceIdNum, session_id: parseInt(id, 10) },
    });
    if (!seance) {
      return NextResponse.json({ error: "Séance non trouvée" }, { status: 404 });
    }

    const body = await request.json();
    const validation = presencesUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Données invalides", details: validation.error.errors }, { status: 400 });
    }

    // Upsert each presence
    await prisma.$transaction(
      validation.data.presences.map(p =>
        prisma.presence.upsert({
          where: {
            seance_id_inscription_id: {
              seance_id: seanceIdNum,
              inscription_id: p.inscription_id,
            },
          },
          update: { present: p.present },
          create: {
            seance_id: seanceIdNum,
            inscription_id: p.inscription_id,
            present: p.present,
          },
        })
      )
    );

    const updatedPresences = await prisma.presence.findMany({
      where: { seance_id: seanceIdNum },
      include: {
        inscription: { include: { utilisateur: true } },
        seance: true,
      },
    });

    return NextResponse.json(updatedPresences);
  } catch (error) {
    console.error("Error updating presences:", error);
    return NextResponse.json({ error: "Impossible de mettre à jour les présences" }, { status: 500 });
  }
}
