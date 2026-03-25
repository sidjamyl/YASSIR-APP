import { NextResponse } from "next/server";
import  prisma from "@/lib/prisma";

// Retourne un objet { [posteId]: nombre }
export async function GET() {
  // On ne compte que les employés actifs, avec une mobilité courante (date_fin = null)
  const mobilites = await prisma.mobilite.findMany({
    where: { date_fin: null, utilisateur: { actif: true } },
    select: { poste_id: true },
  });

  // Compte par poste_id
  const counts: Record<number, number> = {};
  mobilites.forEach(m => {
    if (m.poste_id) {
      counts[m.poste_id] = (counts[m.poste_id] || 0) + 1;
    }
  });

  return NextResponse.json(counts);
}