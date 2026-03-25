import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import validator from "validator";

/**
 * Check if a user exists with the given email
 * GET /api/check-user?email=user@example.com
 */
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const email = url.searchParams.get("email");

    // Validation avec Validator.js
    if (!email || !validator.isEmail(email)) {
      console.error("Email invalide fourni:", email);
      return NextResponse.json({ error: "L'adresse e-mail fournie est invalide ou manquante. Veuillez saisir une adresse e-mail valide." }, { status: 400 });
    }

    const user = await prisma.utilisateur.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        nom: true,
        prenom: true,
        actif: true,
      },
    });

    if (!user) {
      return NextResponse.json({ exists: false }, { status: 200 });
    }

    // Check if user account is active
    if (!user.actif) {
      return NextResponse.json({ 
        exists: true, 
        active: false,
        message: "Ce compte a été désactivé."
      }, { status: 200 });
    }

    // Return basic user info without sensitive data
    return NextResponse.json({
      exists: true,
      active: true,
      user: {
        id: user.id,
        email: user.email,
        nom: user.nom,
        prenom: user.prenom,
      }
    }, { status: 200 });
  } catch (error) {
    console.error("Error checking user:", error);
    return NextResponse.json({ error: "Impossible de vérifier l'utilisateur en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
