/**
 * Middleware de sécurité pour l'accès administrateur
 */

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/authOptions';
import prisma from '@/lib/prisma';

/**
 * Vérifie si l'utilisateur actuel est un administrateur
 */
export async function requireAdmin(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentification requise' },
        { status: 401 }
      );
    }

    // Vérifier que l'utilisateur a les droits d'administrateur
    if (session.user.droits_id !== 1) {
      return NextResponse.json(
        { 
          error: 'Accès refusé - Privilèges administrateur requis',
          required_role: 'admin',
          current_role: session.user.droits_id 
        },
        { status: 403 }
      );
    }

    // Vérifier que le compte est toujours actif
    const user = await prisma.utilisateur.findUnique({
      where: { id: parseInt(session.user.id) },
      include: { droits: true }
    });

    if (!user || !user.actif) {
      return NextResponse.json(
        { error: 'Compte désactivé' },
        { status: 403 }
      );
    }

    return null; // Pas d'erreur, accès autorisé
  } catch (error) {
    console.error('Erreur lors de la vérification admin:', error);
    return NextResponse.json(
      { error: 'Erreur de vérification des privilèges' },
      { status: 500 }
    );
  }
}

/**
 * HOC pour protéger les routes administrateur
 */
export function withAdminAuth(handler: Function) {
  return async (request: NextRequest, context?: any) => {
    const authError = await requireAdmin(request);
    if (authError) {
      return authError;
    }
    
    return handler(request, context);
  };
}

/**
 * Middleware pour les actions sensibles d'administration
 */
export async function requireSuperAdmin(request: NextRequest) {
  const basicAuth = await requireAdmin(request);
  if (basicAuth) return basicAuth;

  try {
    const session = await getServerSession(authOptions);
    const user = await prisma.utilisateur.findUnique({
      where: { id: parseInt(session!.user.id) }
    });

    // Vérifier si c'est le compte admin principal
    if (user?.email !== process.env.ADMIN_EMAIL && user?.matricule !== 'ADMIN001') {
      return NextResponse.json(
        { error: 'Accès refusé - Super administrateur requis' },
        { status: 403 }
      );
    }

    return null;
  } catch (error) {
    console.error('Erreur lors de la vérification super admin:', error);
    return NextResponse.json(
      { error: 'Erreur de vérification des privilèges' },
      { status: 500 }
    );
  }
}