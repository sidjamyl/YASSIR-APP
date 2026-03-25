import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

const inscriptionValidateSchema = z.object({
  validee: z.boolean().optional().default(true),
  convertie_en_formation: z.boolean().optional().default(false),
  services: z
    .object({
      hebergement: z.boolean().default(false),
      hebergement_montant_ht: z.number().optional().nullable(),
      hebergement_montant: z.number().optional().nullable(),
      transport: z.boolean().default(false),
      transport_montant_ht: z.number().optional().nullable(),
      transport_montant: z.number().optional().nullable(),
      restauration: z.boolean().default(false),
      restauration_montant_ht: z.number().optional().nullable(),
      restauration_montant: z.number().optional().nullable(),
    })
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; inscriptionId: string }> }
) {
  try {
    const { id, inscriptionId } = await context.params;

    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(inscriptionId, { min: 1 })) {
      console.error("IDs invalides fournis:", { id, inscriptionId });
      return NextResponse.json({ error: "IDs invalides" }, { status: 400 });
    }

    const sessionId = parseInt(id, 10);
    const inscId = parseInt(inscriptionId, 10);
    const body = await request.json();
    const validation = inscriptionValidateSchema.safeParse(body);

    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json(
        {
          error: "Données invalides",
          details: validation.error.errors,
        },
        { status: 400 }
      );
    }

    const { validee, convertie_en_formation, services } = validation.data;

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: {
        inscriptions: {
          where: { validee: true },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Session non trouvée" }, { status: 404 });
    }

    if (validee && session.inscriptions.length >= session.quota) {
      return NextResponse.json(
        { error: `Le quota de ${session.quota} participants est déjà atteint` },
        { status: 400 }
      );
    }

    const inscription = await prisma.sessionInscription.findUnique({
      where: {
        id: inscId,
        session_id: sessionId,
      },
      include: {
        session: { include: { formation: true } },
        utilisateur: true,
      },
    });

    if (!inscription) {
      return NextResponse.json({ error: "Inscription non trouvée" }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedInscription = await tx.sessionInscription.update({
        where: { id: inscId },
        data: {
          validee,
          convertie_en_formation,
        },
      });

      if (validee) {
        const existingSeances = await tx.seance.findMany({
          where: { session_id: sessionId },
          select: { id: true },
        });

        if (existingSeances.length > 0) {
          await tx.presence.createMany({
            data: existingSeances.map((seance) => ({
              seance_id: seance.id,
              inscription_id: inscId,
              present: true,
            })),
            skipDuplicates: true,
          });
        }
      }

      if (services) {
        await tx.inscriptionService.upsert({
          where: { inscription_id: inscId },
          update: {
            hebergement: services.hebergement,
            hebergement_montant_ht: services.hebergement ? services.hebergement_montant_ht : null,
            hebergement_montant: services.hebergement ? services.hebergement_montant : null,
            transport: services.transport,
            transport_montant_ht: services.transport ? services.transport_montant_ht : null,
            transport_montant: services.transport ? services.transport_montant : null,
            restauration: services.restauration,
            restauration_montant_ht: services.restauration ? services.restauration_montant_ht : null,
            restauration_montant: services.restauration ? services.restauration_montant : null,
          },
          create: {
            inscription_id: inscId,
            hebergement: services.hebergement,
            hebergement_montant_ht: services.hebergement ? services.hebergement_montant_ht : null,
            hebergement_montant: services.hebergement ? services.hebergement_montant : null,
            transport: services.transport,
            transport_montant_ht: services.transport ? services.transport_montant_ht : null,
            transport_montant: services.transport ? services.transport_montant : null,
            restauration: services.restauration,
            restauration_montant_ht: services.restauration ? services.restauration_montant_ht : null,
            restauration_montant: services.restauration ? services.restauration_montant : null,
          },
        });
      }

      if (convertie_en_formation) {
        const currentMobilite = await tx.mobilite.findFirst({
          where: {
            utilisateur_id: inscription.utilisateur_id,
            date_fin: null,
          },
          orderBy: { date_debut: "desc" },
        });

        if (!currentMobilite) {
          throw new Error("Aucune mobilité active trouvée pour cet utilisateur");
        }

        const alreadyAssigned = await tx.formationAssignee.findFirst({
          where: {
            utilisateur_id: inscription.utilisateur_id,
            formation_id: inscription.session.formation_id,
            session_id: inscription.session_id,
          },
        });

        if (!alreadyAssigned) {
          await tx.formationAssignee.create({
            data: {
              utilisateur_id: inscription.utilisateur_id,
              formation_id: inscription.session.formation_id,
              mobilite_id: currentMobilite.id,
              session_id: inscription.session_id,
              date_assignation: new Date(),
              statut: "non_faite",
              date_debut: inscription.session.date_debut,
              date_fin: inscription.session.date_fin,
              competence_acquise: "en_attente",
              valide_par_manager: "en_attente",
            },
          });
        }
      }

      return updatedInscription;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error validating inscription:", error);
    return NextResponse.json(
      {
        error: "Erreur lors de la validation de l'inscription",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
