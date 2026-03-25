import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const inscriptionCreateSchema = z.object({
  utilisateur_ids: z
    .array(z.number().int().positive())
    .min(1, "Au moins un utilisateur doit être spécifié"),
  
  mode: z.enum(["add_only", "replace"]).optional().default("replace"),
});

/**
 * GET – Récupère les inscriptions pour une session spécifique
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    
    // Validation avec Validator.js
    if (!validator.isInt(id, { min: 1 })) {
      console.error("ID de session invalide fourni:", id);
      return NextResponse.json({ error: "L'identifiant de la session est invalide. Vérifiez l'URL ou sélectionnez une session depuis la liste." }, { status: 400 });
    }
    
    const sessionId = parseInt(id, 10);
    const inscriptions = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId },
      include: {
        utilisateur: {
          include: {
            mobilites: {
              where: { date_fin: null },
              include: { poste: true },
              orderBy: { date_debut: "desc" },
              take: 1,
            },
          },
        },
        services: true, // Inclure les services logistiques
        presences: {
          include: { seance: true },
        },
      },
    });

    return NextResponse.json(inscriptions);
  } catch (error) {
    console.error("Error fetching session inscriptions:", error);
    return NextResponse.json(
      { error: "Impossible de récupérer les inscriptions en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}

/**
 * POST – Inscrit un ou plusieurs utilisateurs à une session
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    
    // Validation de l'ID avec Validator.js
    if (!validator.isInt(id, { min: 1 })) {
      console.error("ID de session invalide fourni:", id);
      return NextResponse.json({ error: "L'identifiant de la session est invalide. Vérifiez l'URL ou sélectionnez une session depuis la liste." }, { status: 400 });
    }
    
    const sessionId = parseInt(id, 10);

    // Validation du body avec Zod
    const body = await request.json();
    const validation = inscriptionCreateSchema.safeParse(body);
    
    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json({ 
        error: "Les données fournies ne sont pas valides. Vérifiez les informations saisies.", 
        details: validation.error.errors 
      }, { status: 400 });
    }

    const { utilisateur_ids, mode } = validation.data;

    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { formation: true },
    });
    if (!session) {
      return NextResponse.json({ error: "La session de formation demandée n'existe pas ou a été supprimée. Veuillez actualiser la page." }, { status: 404 });
    }

    // Récupération et filtre des postes compatibles...
    let compatiblePosteIds: number[] = [];
    if (!session.formation.generique) {
      const formationPostes = await prisma.formationPoste.findMany({
        where: { formation_id: session.formation_id },
        select: { poste_id: true },
      });
      compatiblePosteIds = formationPostes.map(fp => fp.poste_id);

      // Vérification des nouveaux utilisateurs
      if (compatiblePosteIds.length > 0) {
        const existing = await prisma.sessionInscription.findMany({
          where: { session_id: sessionId },
          select: { utilisateur_id: true },
        });
        const existingUserIds = existing.map(e => e.utilisateur_id);
        const newUserIds = utilisateur_ids.filter((uid: number) => !existingUserIds.includes(uid));

        const incompatibleUsers = [];
        for (const userId of newUserIds) {
          const userMobilite = await prisma.mobilite.findFirst({
            where: { utilisateur_id: userId, date_fin: null },
            include: { utilisateur: true, poste: true },
            orderBy: { date_debut: "desc" }
          });
          if (!userMobilite || !compatiblePosteIds.includes(userMobilite.poste_id)) {
            incompatibleUsers.push({
              id: userId,
              nom: userMobilite?.utilisateur.nom || "Inconnu",
              prenom: userMobilite?.utilisateur.prenom || "Inconnu",
              poste: userMobilite?.poste?.nom || "Aucun poste"
            });
          }
        }

        if (incompatibleUsers.length > 0) {
          return NextResponse.json({
            error: "Certains utilisateurs ne sont pas compatibles avec cette formation",
            incompatibleUsers
          }, { status: 409 });
        }
      }
    }

    const existing = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId },
      select: { utilisateur_id: true, id: true, validee: true },
    });
    const existingUserIds = existing.map(e => e.utilisateur_id);
    const userIdsToAdd = utilisateur_ids.filter((uid: number) => !existingUserIds.includes(uid));

    // Ajout ou réactivation
    for (const userId of utilisateur_ids) {
      const existingRejected = await prisma.sessionInscription.findFirst({
        where: { session_id: sessionId, utilisateur_id: userId, rejetee: true }
      });
      if (existingRejected) {
        await prisma.sessionInscription.update({
          where: { id: existingRejected.id },
          data: { rejetee: false, validee: false, statut: "inscrit" }
        });
      } else if (!existingUserIds.includes(userId)) {
        // Crée une nouvelle inscription
        await prisma.sessionInscription.create({
          data: {
            session_id: sessionId,
            utilisateur_id: userId,
            statut: "non_faite",
            date_inscription: new Date(),
            validee: false,
            convertie_en_formation: false,
            rejetee: false,
          },
        });
      }
    }

    const inscriptions = await prisma.sessionInscription.findMany({
      where: { session_id: sessionId },
      include: {
        utilisateur: {
          include: {
            mobilites: {
              where: { date_fin: null },
              include: { poste: true },
              orderBy: { date_debut: "desc" },
              take: 1,
            },
          },
        },
      },
    });
    return NextResponse.json(inscriptions);
  } catch (error) {
    console.error("Erreur POST inscriptions:", error);
    return NextResponse.json(
      { error: "Impossible d'enregistrer les inscriptions en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." },
      { status: 500 }
    );
  }
}
