import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const sessionInscriptionSchema = z.object({
  sessionId: z.number().int().positive("L'ID de session doit être un entier positif"),
});

// GET : sessions éligibles pour un utilisateur
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Validation de l'ID avec Validator.js
    if (!validator.isInt(id, { min: 1 })) {
      console.error("ID utilisateur invalide fourni:", id);
      return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
    }
    
    const userId = parseInt(id, 10);

    // Récupérer le poste actuel de l'utilisateur
    const mobilite = await prisma.mobilite.findFirst({
      where: { utilisateur_id: userId, date_fin: null },
      include: { poste: true }
    });

    // Sessions liées au poste actuel
    let sessionsByPoste: any[] = [];
    if (mobilite) {
      sessionsByPoste = await prisma.session.findMany({
        where: {
          formation: {
            postes: { some: { poste_id: mobilite.poste_id } }
          },
          date_fin: { gte: new Date() }
        },
        include: {
          formation: { include: { postes: { include: { poste: true } } } },
          inscriptions: { where: { utilisateur_id: userId } }
        }
      });
    }

    // Sessions génériques (formation.generique = true) auxquelles il n'est pas inscrit
    const sessionsGeneriques = await prisma.session.findMany({
      where: {
        formation: {
          generique: true
        },
        date_fin: { gte: new Date() },
        inscriptions: {
          none: { utilisateur_id: userId }
        }
      },
      include: {
        formation: { include: { postes: { include: { poste: true } } } },
        inscriptions: { where: { utilisateur_id: userId } }
      }
    });

    // Filtrer les sessions par poste : pas déjà inscrit
    const eligibleSessionsByPoste = sessionsByPoste.filter(
      (session) => session.inscriptions.length === 0
    );

    // Fusionner et éviter les doublons (par id)
    const allEligibleSessions = [
      ...eligibleSessionsByPoste,
      ...sessionsGeneriques.filter(
        sg => !eligibleSessionsByPoste.some(sp => sp.id === sg.id)
      )
    ];

    return NextResponse.json(allEligibleSessions);
  } catch (error) {
    console.error("Erreur sessions_eligibles:", error);
    return NextResponse.json({ error: "Impossible de récupérer les sessions éligibles en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}

// POST : inscrire l'utilisateur à une session
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Validation de l'ID avec Validator.js
    if (!validator.isInt(id, { min: 1 })) {
      console.error("ID utilisateur invalide fourni:", id);
      return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
    }
    
    const userId = parseInt(id, 10);

    // Validation du body avec Zod
    const body = await request.json();
    const validation = sessionInscriptionSchema.safeParse(body);
    
    if (!validation.success) {
      console.error("Erreur de validation du body:", validation.error.errors);
      return NextResponse.json({ 
        error: "Les données fournies ne sont pas valides. Vérifiez les informations saisies.", 
        details: validation.error.errors 
      }, { status: 400 });
    }

    const { sessionId } = validation.data;

    // Vérifier qu'il n'est pas déjà inscrit
    const already = await prisma.sessionInscription.findFirst({
      where: { utilisateur_id: userId, session_id: sessionId }
    });
    if (already) return NextResponse.json({ error: "Cet employé est déjà inscrit à cette session de formation." }, { status: 400 });

    // Créer l'inscription
    const inscription = await prisma.sessionInscription.create({
      data: {
        utilisateur_id: userId,
        session_id: sessionId,
        validee: false
      }
    });

    return NextResponse.json(inscription);
  } catch (error) {
    console.error("Erreur inscription session:", error);
    return NextResponse.json({ error: "Impossible de traiter l'inscription en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}