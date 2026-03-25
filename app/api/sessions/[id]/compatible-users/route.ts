import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";

/**
 * GET - Récupère la liste des utilisateurs compatibles pour une session
 * Si l'utilisateur connecté est un manager, ne retourne que ses employés assignés
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  
  // Validation de l'ID avec Validator.js
  if (!validator.isInt(id, { min: 1 })) {
    console.error("ID session invalide fourni:", id);
    return NextResponse.json(
      { error: "L'identifiant de la session est invalide. Vérifiez l'URL ou sélectionnez une session depuis la liste." },
      { status: 400 }
    );
  }
  
  const sessionId = parseInt(id);

  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: "Vous n'êtes pas connecté. Veuillez vous authentifier pour accéder à cette ressource." },
        { status: 401 }
      );
    }

    const currentUserId = parseInt(session.user.id);
    const currentUserRole = session.user.droits_id;

    const sessionData = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { formation: true },
    });

    if (!sessionData) {
      return NextResponse.json(
        { error: "La session de formation demandée n'existe pas ou a été supprimée. Veuillez actualiser la page." },
        { status: 404 }
      );
    }

    // Récupère les inscriptions existantes qui ne sont pas rejetées
    const existingInscriptions = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId, rejetee: false },
      select: { utilisateur_id: true },
    });
    const alreadyEnrolledUserIds = existingInscriptions.map(i => i.utilisateur_id);

    const formationPostes = await prisma.formationPoste.findMany({
      where: { formation_id: sessionData.formation_id },
      select: { poste_id: true },
    });

    const posteIds = formationPostes.map(fp => fp.poste_id);

    const baseFilter: any = {
      // Inclure les employés actifs ET inactifs pour l'inscription
      // Exclut les utilisateurs déjà inscrits
      id: { notIn: alreadyEnrolledUserIds },
    };

    if (currentUserRole === 3 ) {
      // Récupérer les IDs des employés assignés au manager
      const managedEmployees = await prisma.utilisateur.findMany({
        where: {
          manager_id: currentUserId,
        },
        select: { id: true },
      });

      const managedEmployeeIds = managedEmployees.map(e => e.id);

      // Ajouter le filtre pour ne récupérer que les employés du manager
      baseFilter.id = {
        notIn: alreadyEnrolledUserIds,
        in: managedEmployeeIds
      };

      // Si le manager n'a aucun employé assigné, retourner un tableau vide
      if (managedEmployeeIds.length === 0) {
        return NextResponse.json([]);
      }
    }

    // Logique selon si la formation est générique ou spécifique
    if (sessionData.formation.generique || posteIds.length === 0) {
      const allUsers = await prisma.utilisateur.findMany({
        where: baseFilter,
        include: {
          mobilites: {
            include: { poste: true },
            orderBy: { date_debut: "desc" },
            take: 1,
          },
        },
      });

      return NextResponse.json(allUsers);
    } else {
      // Ajouter le filtre des postes compatibles
      const compatibleUsersFilter = {
        ...baseFilter,
        mobilites: {
          some: {
            poste_id: { in: posteIds },
            date_fin: null,
          },
        },
      };

      const compatibleUsers = await prisma.utilisateur.findMany({
        where: compatibleUsersFilter,
        include: {
          mobilites: {
            include: { poste: true },
            orderBy: { date_debut: "desc" },
            take: 1,
          },
        },
      });

      return NextResponse.json(compatibleUsers);
    }
  } catch (error) {
    console.error("[COMPATIBLE-USERS] Error fetching compatible users:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer la liste des utilisateurs compatibles en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}
