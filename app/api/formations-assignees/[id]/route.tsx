import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";
import {
  formationAttestationDocumentMetadataSelect,
  sessionSupportDocumentMetadataSelect,
} from "@/lib/training-documents";

// --- Schémas de validation Zod ---
const formationAssigneeUpdateSchema = z.object({
  statut: z.enum(["non_faite", "en_cours", "completee"]).optional(),
  
  competence_acquise: z.enum(["en_attente", "validee", "rejetee"]).optional(),
  
  valide_par_manager: z.enum(["en_attente", "validee", "rejetee"]).optional(),
  
  date_debut: z
    .union([z.string(), z.null()])
    .refine((val) => val === null || validator.isISO8601(val), {
      message: "Format de date de début invalide (ISO 8601 requis)",
    })
    .transform((val) => val === null ? null : new Date(val))
    .optional(),
  
  date_fin: z
    .union([z.string(), z.null()])
    .refine((val) => val === null || validator.isISO8601(val), {
      message: "Format de date de fin invalide (ISO 8601 requis)",
    })
    .transform((val) => val === null ? null : new Date(val))
    .optional(),
});

// GET
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  
  if (!validator.isInt(idStr, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant de la formation assignée est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
  }
  
  const id = parseInt(idStr);
  
  try {
    const formationAssignee = await prisma.formationAssignee.findUnique({
      where: { id },
      include: {
        formation: true,
        utilisateur: true,
        session: {
          include: {
            support_documents: {
              select: sessionSupportDocumentMetadataSelect,
              orderBy: { uploaded_at: "desc" },
            },
          },
        },
        attestation_documents: {
          select: formationAttestationDocumentMetadataSelect,
          orderBy: { uploaded_at: "desc" },
        },
      },
    });
    if (!formationAssignee) {
      return NextResponse.json({ error: "La formation assignée demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }
    return NextResponse.json(formationAssignee);
  } catch (error) {
    console.error("Error fetching formation assignee:", error);
    return NextResponse.json({ error: "Impossible de récupérer la formation assignée en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

// PATCH
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  
  if (!validator.isInt(idStr, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant de la formation assignée est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
  }
  
  const id = parseInt(idStr);
  
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = formationAssigneeUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][formations-assignees][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { statut, competence_acquise, valide_par_manager, date_debut, date_fin } = parsed.data;

    const fa = await prisma.formationAssignee.findUnique({
      where: { id },
      include: { session: true },
    });
    if (!fa) {
      return NextResponse.json({ error: "La formation assignée demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }

    // Construction de l'objet de mise à jour
    const updateData: any = {};

    if (typeof statut === "string") updateData.statut = statut;
    updateData.competence_acquise = competence_acquise;
    updateData.valide_par_manager = valide_par_manager;

    // Dates : les valeurs sont déjà transformées par Zod
    if (date_debut !== undefined) updateData.date_debut = date_debut;
    if (date_fin !== undefined) updateData.date_fin = date_fin;

    // Si rien à mettre à jour
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "Aucune donnée à mettre à jour n'a été fournie. Veuillez modifier au moins un champ." }, { status: 400 });
    }

    const updated = await prisma.formationAssignee.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating formation assignee:", error);
    return NextResponse.json({ error: "Impossible de mettre à jour la formation assignée en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

// DELETE
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  
  if (!validator.isInt(idStr, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant de la formation assignée est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
  }
  
  const id = parseInt(idStr);
  try {
    const fa = await prisma.formationAssignee.findUnique({ where: { id } });
    if (!fa) {
      return NextResponse.json({ error: "La formation assignée demandée n'existe pas ou a été supprimée." }, { status: 404 });
    }
    await prisma.formationAssignee.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting formation assignée:", error);
    return NextResponse.json({ error: "Impossible de supprimer la formation assignée en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
