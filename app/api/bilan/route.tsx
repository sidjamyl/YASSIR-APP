import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import validator from "validator";

/** GET – Bilan: liste des employés ayant suivi au moins une formation par année */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const anneeStr = searchParams.get("annee");

    if (!anneeStr || !validator.isInt(anneeStr, { min: 2000, max: 2100 })) {
      return NextResponse.json({ error: "Année invalide" }, { status: 400 });
    }

    const annee = parseInt(anneeStr, 10);
    const startOfYear = new Date(annee, 0, 1);
    const endOfYear = new Date(annee, 11, 31, 23, 59, 59);

    // Get all FormationAssignees with statut "completee" or "en_cours" that have date_fin within the year 
    // OR session date_fin within the year
    const formationAssignees = await prisma.formationAssignee.findMany({
      where: {
        OR: [
          {
            statut: { in: ["completee", "en_cours"] },
            date_fin: { gte: startOfYear, lte: endOfYear },
          },
          {
            statut: { in: ["completee", "en_cours"] },
            session: {
              date_fin: { gte: startOfYear, lte: endOfYear },
            },
          },
        ],
      },
      include: {
        utilisateur: {
          include: {
            siege: true,
            categorie: true,
          },
        },
        formation: true,
        session: true,
      },
    });

    // Group by utilisateur
    const employeeMap = new Map<number, {
      id: number;
      nom: string;
      prenom: string;
      matricule: string;
      siege?: string;
      categorie?: string;
      formations: {
        id: number;
        nom: string;
        session_nom?: string;
        statut: string;
        date_fin?: string | null;
      }[];
    }>();

    for (const fa of formationAssignees) {
      if (!fa.utilisateur) continue;
      const emp = employeeMap.get(fa.utilisateur.id) || {
        id: fa.utilisateur.id,
        nom: fa.utilisateur.nom,
        prenom: fa.utilisateur.prenom,
        matricule: fa.utilisateur.matricule,
        siege: fa.utilisateur.siege?.nom,
        categorie: fa.utilisateur.categorie?.nom,
        formations: [],
      };

      emp.formations.push({
        id: fa.formation.id,
        nom: fa.formation.nom,
        session_nom: fa.session?.nom,
        statut: fa.statut,
        date_fin: fa.date_fin?.toISOString() || fa.session?.date_fin?.toISOString() || null,
      });

      employeeMap.set(fa.utilisateur.id, emp);
    }

    const result = Array.from(employeeMap.values())
      .sort((a, b) => a.nom.localeCompare(b.nom));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching bilan:", error);
    return NextResponse.json({ error: "Impossible de récupérer le bilan" }, { status: 500 });
  }
}
