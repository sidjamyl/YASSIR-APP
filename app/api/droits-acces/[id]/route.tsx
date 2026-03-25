import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const droitAccesUpdateSchema = z.object({
  peut_voir_tous_les_passeports: z.boolean().optional(),
  peut_ajouter_formation: z.boolean().optional(),
  peut_valider_formations: z.boolean().optional(),
  peut_modifier_mobilite: z.boolean().optional(),
  peut_assigner_formation: z.boolean().optional(),
  peut_voir_stats_globale: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id: idStr } = await params;
  const id = parseInt(idStr);
  if (isNaN(id)) {
    return NextResponse.json({ error: "L'identifiant du droit d'accès est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
  }
  try {
    const droitAcces = await prisma.droitAcces.findUnique({
      where: { id },
      include: {
        utilisateurs: {
          select: { id: true, nom: true, prenom: true, email: true },
        },
      },
    });
    if (!droitAcces) {
      return NextResponse.json({ error: "Le droit d'accès demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }
    return NextResponse.json(droitAcces);
  } catch (error) {
    console.error("Error fetching droit d'accès:", error);
    return NextResponse.json({ error: "Impossible de récupérer le droit d'accès en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  const { id: idStr } = await params;
  
  if (!validator.isInt(idStr, { min: 1 })) {
    return NextResponse.json({ error: "L'identifiant du droit d'accès est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
  }
  
  const id = parseInt(idStr);
  
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = droitAccesUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][droits-acces][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      peut_voir_tous_les_passeports,
      peut_ajouter_formation,
      peut_valider_formations,
      peut_modifier_mobilite,
      peut_assigner_formation,
      peut_voir_stats_globale,
    } = parsed.data;

    const existingDroit = await prisma.droitAcces.findUnique({ where: { id } });
    if (!existingDroit) {
      return NextResponse.json({ error: "Le droit d'accès demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }

    const updateData: Record<string, any> = {};
    if (peut_voir_tous_les_passeports !== undefined) updateData.peut_voir_tous_les_passeports = peut_voir_tous_les_passeports;
    if (peut_ajouter_formation !== undefined) updateData.peut_ajouter_formation = peut_ajouter_formation;
    if (peut_valider_formations !== undefined) updateData.peut_valider_formations = peut_valider_formations;
    if (peut_modifier_mobilite !== undefined) updateData.peut_modifier_mobilite = peut_modifier_mobilite;
    if (peut_assigner_formation !== undefined) updateData.peut_assigner_formation = peut_assigner_formation;
    if (peut_voir_stats_globale !== undefined) updateData.peut_voir_stats_globale = peut_voir_stats_globale;

    const updatedDroitAcces = await prisma.droitAcces.update({
      where: { id },
      data: updateData,
    });
    return NextResponse.json(updatedDroitAcces);
  } catch (error) {
    console.error("Error updating droit d'accès:", error);
    return NextResponse.json({ error: "Impossible de modifier le droit d'accès en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id: idStr } = await params;
  const id = parseInt(idStr);
  if (isNaN(id)) {
    return NextResponse.json({ error: "L'identifiant du droit d'accès est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
  }
  try {
    const droitAcces = await prisma.droitAcces.findUnique({
      where: { id },
      include: {
        utilisateurs: {
          select: { id: true, nom: true, prenom: true },
        },
      },
    });
    if (!droitAcces) {
      return NextResponse.json({ error: "Le droit d'accès demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }
    if (id === 1) {
      return NextResponse.json({ error: "Impossible de supprimer les droits d'accès par défaut. Ces droits sont nécessaires au fonctionnement du système." }, { status: 409 });
    }
    if (droitAcces.utilisateurs.length > 0) {
      return NextResponse.json(
        {
          error: "Impossible de supprimer ce droit d'accès car des utilisateurs y sont rattachés. Veuillez d'abord réaffecter ces utilisateurs à un autre profil de droits.",
          users: droitAcces.utilisateurs,
        },
        { status: 409 }
      );
    }
    await prisma.droitAcces.delete({ where: { id } });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting droit d'accès:", error);
    return NextResponse.json({ error: "Impossible de supprimer le droit d'accès en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
