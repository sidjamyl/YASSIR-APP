import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";
import {
  formationAttestationDocumentMetadataSelect,
  sessionSupportDocumentMetadataSelect,
} from "@/lib/training-documents";

/**
 * GET - Récupère les formations assignées d'un utilisateur
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  
  // Validation de l'ID avec Validator.js
  if (!validator.isInt(id, { min: 1 })) {
    console.error("ID utilisateur invalide fourni:", id);
    return NextResponse.json(
      { error: "ID utilisateur invalide" },
      { status: 400 }
    );
  }
  
  const userId = parseInt(id);

  try {
    const url = new URL(request.url);
    const include = url.searchParams.get("include");
    const includeEntities = include?.split(",") || [];

    const includeOptions: any = {};

    if (includeEntities.includes("formation")) {
      includeOptions.formation = true;
    }

    if (includeEntities.includes("mobilite")) {
      includeOptions.mobilite = {
        include: {
          poste: true,
        },
      };
    }

    if (includeEntities.includes("session")) {
      includeOptions.session = {
        include: {
          support_documents: {
            select: sessionSupportDocumentMetadataSelect,
            orderBy: { uploaded_at: "desc" },
          },
        },
      };
    }

    if (includeEntities.includes("attestations")) {
      includeOptions.attestation_documents = {
        select: formationAttestationDocumentMetadataSelect,
        orderBy: { uploaded_at: "desc" },
      };
    }

    const formations = await prisma.formationAssignee.findMany({
      where: {
        utilisateur_id: userId,
      },
      include: includeOptions,
      orderBy: [
        { statut: "asc" },
        { date_assignation: "desc" },
      ],
    });

    return NextResponse.json(formations);
  } catch (error) {
    console.error("Error fetching user formations:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération des formations assignées" },
      { status: 500 }
    );
  }
}
