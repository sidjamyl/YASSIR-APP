import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

/**
 * POST /api/auth/check-roles
 * Valide les identifiants et retourne les rôles disponibles.
 * Utilisé par la page de login pour savoir si un sélecteur de rôle est nécessaire.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "L'adresse e-mail et le mot de passe sont requis." },
        { status: 400 }
      );
    }

    const user = await prisma.utilisateur.findUnique({
      where: { email },
      include: {
        droits: true,
        sous_comptes: { include: { droits: true } },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "L'adresse email ou le mot de passe est incorrect." },
        { status: 401 }
      );
    }

    if (!user.actif) {
      return NextResponse.json(
        { error: "Votre compte est inactif. Veuillez contacter l'administrateur." },
        { status: 403 }
      );
    }

    const isValid = await bcrypt.compare(password, user.mot_de_passe);
    if (!isValid) {
      return NextResponse.json(
        { error: "L'adresse email ou le mot de passe est incorrect." },
        { status: 401 }
      );
    }

    // Construire la liste des rôles
    const roleLabels: Record<number, string> = { 1: "Administrateur", 2: "Employé", 3: "Manager" };
    const availableRoles = [
      {
        droits_id: user.droits_id!,
        label: roleLabels[user.droits_id!] || `Rôle ${user.droits_id}`,
        isPrimary: true,
      },
      ...user.sous_comptes.map((sc) => ({
        droits_id: sc.droits_id,
        label: sc.label || roleLabels[sc.droits_id] || `Rôle ${sc.droits_id}`,
        isPrimary: false,
      })),
    ];

    return NextResponse.json({
      hasMultipleRoles: availableRoles.length > 1,
      availableRoles,
      user: {
        id: user.id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Erreur lors de la vérification des rôles:", error);
    return NextResponse.json(
      { error: "Impossible de vérifier les rôles disponibles. Veuillez réessayer." },
      { status: 500 }
    );
  }
}
