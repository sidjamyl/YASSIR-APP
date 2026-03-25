import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

const seanceCreateSchema = z.object({
  date: z.string().refine(val => validator.isISO8601(val), { message: "Format de date invalide" }),
  duree_heures: z.number().min(0.5).max(24),
  description: z.string().max(500).optional().nullable(),
});

/** GET – Liste des séances d'une session */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!validator.isInt(id, { min: 1 })) {
      return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
    }
    const sessionId = parseInt(id, 10);

    const seances = await prisma.seance.findMany({
      where: { session_id: sessionId },
      include: {
        presences: {
          include: { inscription: { include: { utilisateur: true } } },
        },
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json(seances);
  } catch (error) {
    console.error("Error fetching seances:", error);
    return NextResponse.json({ error: "Impossible de récupérer les séances" }, { status: 500 });
  }
}

/** POST – Créer une nouvelle séance pour la session */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!validator.isInt(id, { min: 1 })) {
      return NextResponse.json({ error: "ID de session invalide" }, { status: 400 });
    }
    const sessionId = parseInt(id, 10);

    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (!session) {
      return NextResponse.json({ error: "Session non trouvée" }, { status: 404 });
    }

    const body = await request.json();
    const validation = seanceCreateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Données invalides", details: validation.error.errors }, { status: 400 });
    }

    const { date, duree_heures, description } = validation.data;

    const seance = await prisma.seance.create({
      data: {
        session_id: sessionId,
        date: new Date(date),
        duree_heures,
        description: description || null,
      },
      include: { presences: true },
    });

    // Auto-create presences for all validated inscriptions
    const validatedInscriptions = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId, validee: true },
    });

    if (validatedInscriptions.length > 0) {
      await prisma.presence.createMany({
        data: validatedInscriptions.map(insc => ({
          seance_id: seance.id,
          inscription_id: insc.id,
          present: true,
        })),
        skipDuplicates: true,
      });
    }

    // Return with presences
    const seanceWithPresences = await prisma.seance.findUnique({
      where: { id: seance.id },
      include: {
        presences: {
          include: { inscription: { include: { utilisateur: true } } },
        },
      },
    });

    return NextResponse.json(seanceWithPresences, { status: 201 });
  } catch (error) {
    console.error("Error creating seance:", error);
    return NextResponse.json({ error: "Impossible de créer la séance" }, { status: 500 });
  }
}
