import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;                  // 1) await params
  const userId = parseInt(idStr, 10);
  if (isNaN(userId)) {
    return NextResponse.json({ error: "L'identifiant de l'employé est invalide. Vérifiez l'URL ou sélectionnez un employé depuis la liste." }, { status: 400 });
  }

  try {
    const utilisateur = await prisma.utilisateur.findUnique({ where: { id: userId } });
    if (!utilisateur) {
      return NextResponse.json({ error: "L'employé demandé n'existe pas ou a été supprimé." }, { status: 404 });
    }

    const mobilites = await prisma.mobilite.findMany({
      where: { utilisateur_id: userId },
      include: {
        poste: true,
        cachet: true,
        formations_assignees: { include: { formation: true } },
      },
      orderBy: { date_debut: "desc" },
    });

    return NextResponse.json({ utilisateur, mobilites });
  } catch (error) {
    console.error("Error fetching user passport:", error);
    return NextResponse.json({ error: "Impossible de traiter votre demande en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}
