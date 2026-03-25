import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";
import {
  formationAttestationDocumentMetadataSelect,
  sessionSupportDocumentMetadataSelect,
} from "@/lib/training-documents";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; inscriptionId: string }> }
) {
  try {
    const { id, inscriptionId } = await params;
    
    // Validation des IDs avec Validator.js
    if (!validator.isInt(id, { min: 1 }) || !validator.isInt(inscriptionId, { min: 1 })) {
      console.error("Paramètres invalides fournis:", { id, inscriptionId });
      return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
    }
    
    const sessionId = parseInt(id, 10);
    const inscId = parseInt(inscriptionId, 10);

    // On récupère l'inscription
    const inscription = await prisma.sessionInscription.findUnique({
      where: { id: inscId },
    });

    if (!inscription || inscription.session_id !== sessionId) {
      return NextResponse.json({ error: "Inscription non trouvée" }, { status: 404 });
    }

    if (!inscription.validee || !inscription.convertie_en_formation) {
      return NextResponse.json({ error: "Inscription non validée ou non convertie" }, { status: 400 });
    }

    // On cherche la formation assignée liée à cette session et cet utilisateur
    const formationAssignee = await prisma.formationAssignee.findFirst({
      where: {
        session_id: sessionId,
        utilisateur_id: inscription.utilisateur_id,
      },
      include: {
        session: {
          include: {
            support_documents: {
              select: sessionSupportDocumentMetadataSelect,
              orderBy: { uploaded_at: "desc" },
            },
          },
        },
        formation: true,
        utilisateur: true,
        attestation_documents: {
          select: formationAttestationDocumentMetadataSelect,
          orderBy: { uploaded_at: "desc" },
        },
      },
    });

    if (!formationAssignee) {
      return NextResponse.json({ error: "Aucune formation assignée trouvée" }, { status: 404 });
    }

    return NextResponse.json(formationAssignee);
  } catch (error) {
    console.error("Erreur récupération formation assignée:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
