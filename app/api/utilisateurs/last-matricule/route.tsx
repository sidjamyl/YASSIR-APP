import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    // Récupérer tous les matricules et les trier pour trouver le dernier
    const users = await prisma.utilisateur.findMany({
      select: {
        matricule: true
      },
      orderBy: {
        matricule: 'desc'
      },
      take: 1
    });

    const lastMatricule = users.length > 0 ? users[0].matricule : "EMP0000";
    
    return NextResponse.json({ lastMatricule });
  } catch (error) {
    console.error("Error fetching last matricule:", error);
    return NextResponse.json(
      { error: "Une erreur est survenue lors de la récupération du dernier matricule" },
      { status: 500 }
    );
  }
}