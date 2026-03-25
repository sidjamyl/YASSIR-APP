import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";

const sousCompteSchema = z.object({
  droits_id: z.number().int().min(1).max(3),
  label: z.string().optional().nullable(),
});

// GET /api/utilisateurs/[id]/sous-comptes - Liste des sous-comptes d'un utilisateur
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const utilisateurId = Number(id);
    if (isNaN(utilisateurId)) {
      return NextResponse.json(
        { error: "L'identifiant de l'employé est invalide." },
        { status: 400 }
      );
    }

    const sousComptes = await prisma.sousCompte.findMany({
      where: { utilisateur_id: utilisateurId },
      include: { droits: true },
      orderBy: { id: "asc" },
    });

    return NextResponse.json(sousComptes);
  } catch (error) {
    console.error("Erreur lors de la récupération des sous-comptes:", error);
    return NextResponse.json(
      { error: "Impossible de charger les sous-comptes de cet employé. Veuillez réessayer." },
      { status: 500 }
    );
  }
}

// POST /api/utilisateurs/[id]/sous-comptes - Ajouter un sous-compte
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const utilisateurId = Number(id);
    if (isNaN(utilisateurId)) {
      return NextResponse.json(
        { error: "L'identifiant de l'employé est invalide." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = sousCompteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Les données fournies ne sont pas valides. Vérifiez le rôle sélectionné." },
        { status: 400 }
      );
    }

    const { droits_id, label } = parsed.data;

    // Vérifier que l'utilisateur existe
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: utilisateurId },
    });
    if (!utilisateur) {
      return NextResponse.json(
        { error: "L'employé demandé n'existe pas ou a été supprimé." },
        { status: 404 }
      );
    }

    // Vérifier que le rôle est différent du rôle principal
    if (utilisateur.droits_id === droits_id) {
      return NextResponse.json(
        { error: "Ce rôle est déjà le rôle principal de cet employé. Choisissez un rôle différent." },
        { status: 409 }
      );
    }

    // Vérifier que ce sous-compte n'existe pas déjà
    const existing = await prisma.sousCompte.findUnique({
      where: {
        utilisateur_id_droits_id: {
          utilisateur_id: utilisateurId,
          droits_id,
        },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Un sous-compte avec ce rôle existe déjà pour cet employé." },
        { status: 409 }
      );
    }

    // Générer un label par défaut si absent
    const roleLabels: Record<number, string> = { 1: "Administrateur", 2: "Employé", 3: "Manager" };
    const defaultLabel = roleLabels[droits_id] || `Rôle ${droits_id}`;

    const sousCompte = await prisma.sousCompte.create({
      data: {
        utilisateur_id: utilisateurId,
        droits_id,
        label: label || defaultLabel,
      },
      include: { droits: true },
    });

    return NextResponse.json(sousCompte, { status: 201 });
  } catch (error) {
    console.error("Erreur lors de la création du sous-compte:", error);
    return NextResponse.json(
      { error: "Impossible de créer le sous-compte. Veuillez réessayer." },
      { status: 500 }
    );
  }
}

// DELETE /api/utilisateurs/[id]/sous-comptes - Supprimer un sous-compte
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const utilisateurId = Number(id);
    if (isNaN(utilisateurId)) {
      return NextResponse.json(
        { error: "L'identifiant de l'employé est invalide." },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const sousCompteId = Number(searchParams.get("sousCompteId"));
    if (isNaN(sousCompteId)) {
      return NextResponse.json(
        { error: "L'identifiant du sous-compte est invalide." },
        { status: 400 }
      );
    }

    // Vérifier que le sous-compte existe et appartient à cet utilisateur
    const sousCompte = await prisma.sousCompte.findFirst({
      where: { id: sousCompteId, utilisateur_id: utilisateurId },
    });
    if (!sousCompte) {
      return NextResponse.json(
        { error: "Le sous-compte demandé n'existe pas ou ne correspond pas à cet employé." },
        { status: 404 }
      );
    }

    await prisma.sousCompte.delete({ where: { id: sousCompteId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erreur lors de la suppression du sous-compte:", error);
    return NextResponse.json(
      { error: "Impossible de supprimer le sous-compte. Veuillez réessayer." },
      { status: 500 }
    );
  }
}
