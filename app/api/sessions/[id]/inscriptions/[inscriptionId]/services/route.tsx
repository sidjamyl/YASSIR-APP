import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

const servicesUpdateSchema = z.object({
  hebergement: z.boolean().optional(),
  hebergement_montant_ht: z.number().nullable().optional(),
  hebergement_montant: z.number().nullable().optional(),
  transport: z.boolean().optional(),
  transport_montant_ht: z.number().nullable().optional(),
  transport_montant: z.number().nullable().optional(),
  restauration: z.boolean().optional(),
  restauration_montant_ht: z.number().nullable().optional(),
  restauration_montant: z.number().nullable().optional(),
});

/** PATCH – Modifier les services d'une inscription */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; inscriptionId: string }> }
) {
  try {
    const { id, inscriptionId } = await context.params;
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(inscriptionId, { min: 1 })) {
      return NextResponse.json({ error: "IDs invalides" }, { status: 400 });
    }

    const inscId = parseInt(inscriptionId, 10);

    const inscription = await prisma.sessionInscription.findFirst({
      where: { id: inscId, session_id: parseInt(id, 10) },
    });
    if (!inscription) {
      return NextResponse.json({ error: "Inscription non trouvée" }, { status: 404 });
    }

    const body = await request.json();
    const validation = servicesUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Données invalides", details: validation.error.errors }, { status: 400 });
    }

    const data = validation.data;
    const updateData: Record<string, unknown> = {};

    if (data.hebergement !== undefined) {
      updateData.hebergement = data.hebergement;
      if (!data.hebergement) {
        updateData.hebergement_montant_ht = null;
        updateData.hebergement_montant = null;
      }
    }
    if (data.hebergement && data.hebergement_montant_ht !== undefined) {
      updateData.hebergement_montant_ht = data.hebergement_montant_ht;
    }
    if (data.hebergement && data.hebergement_montant !== undefined) {
      updateData.hebergement_montant = data.hebergement_montant;
    }

    if (data.transport !== undefined) {
      updateData.transport = data.transport;
      if (!data.transport) {
        updateData.transport_montant_ht = null;
        updateData.transport_montant = null;
      }
    }
    if (data.transport && data.transport_montant_ht !== undefined) {
      updateData.transport_montant_ht = data.transport_montant_ht;
    }
    if (data.transport && data.transport_montant !== undefined) {
      updateData.transport_montant = data.transport_montant;
    }

    if (data.restauration !== undefined) {
      updateData.restauration = data.restauration;
      if (!data.restauration) {
        updateData.restauration_montant_ht = null;
        updateData.restauration_montant = null;
      }
    }
    if (data.restauration && data.restauration_montant_ht !== undefined) {
      updateData.restauration_montant_ht = data.restauration_montant_ht;
    }
    if (data.restauration && data.restauration_montant !== undefined) {
      updateData.restauration_montant = data.restauration_montant;
    }

    const service = await prisma.inscriptionService.upsert({
      where: { inscription_id: inscId },
      update: updateData,
      create: {
        inscription_id: inscId,
        hebergement: data.hebergement ?? false,
        hebergement_montant_ht: data.hebergement ? data.hebergement_montant_ht ?? null : null,
        hebergement_montant: data.hebergement ? data.hebergement_montant ?? null : null,
        transport: data.transport ?? false,
        transport_montant_ht: data.transport ? data.transport_montant_ht ?? null : null,
        transport_montant: data.transport ? data.transport_montant ?? null : null,
        restauration: data.restauration ?? false,
        restauration_montant_ht: data.restauration ? data.restauration_montant_ht ?? null : null,
        restauration_montant: data.restauration ? data.restauration_montant ?? null : null,
      },
    });

    return NextResponse.json(service);
  } catch (error) {
    console.error("Error updating services:", error);
    return NextResponse.json({ error: "Impossible de modifier les services" }, { status: 500 });
  }
}
