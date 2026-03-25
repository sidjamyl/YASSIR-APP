import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

/**
 * @swagger
 * /api/formations/search:
 *   get:
 *     description: Rechercher des formations avec filtres
 *     tags:
 *       - Formations
 *     parameters:
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         description: Terme de recherche pour le nom ou la description
 *       - in: query
 *         name: obligatoire
 *         schema:
 *           type: boolean
 *         description: Filtre pour les formations obligatoires
 *       - in: query
 *         name: generique
 *         schema:
 *           type: boolean
 *         description: Filtre pour les formations génériques
 *       - in: query
 *         name: poste_id
 *         schema:
 *           type: integer
 *         description: Filtre par ID de poste associé
 *     responses:
 *       200:
 *         description: Liste des formations qui correspondent aux critères
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     example: 1
 *                   nom:
 *                     type: string
 *                     example: "React Fondamentaux"
 *                   obligatoire:
 *                     type: boolean
 *                     example: true
 *                   description:
 *                     type: string
 *                     example: "Formation sur les bases de React"
 *                   generique:
 *                     type: boolean
 *                     example: true
 *                   poste_id:
 *                     type: integer
 *                     nullable: true
 *                     example: null
 *                   poste:
 *                     type: object
 *                     nullable: true
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 2
 *                       nom:
 *                         type: string
 *                         example: "Développeur Frontend"
 *       500:
 *         description: Erreur serveur
 */
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const query = url.searchParams.get('query');
    const obligatoire = url.searchParams.get('obligatoire') === 'true' ? true : 
                        url.searchParams.get('obligatoire') === 'false' ? false : undefined;
    const generique = url.searchParams.get('generique') === 'true' ? true : 
                      url.searchParams.get('generique') === 'false' ? false : undefined;
    const posteIdParam = url.searchParams.get('poste_id');
    const posteId = posteIdParam && validator.isInt(posteIdParam, { min: 1 }) ? 
                    parseInt(posteIdParam) : 
                    undefined;

    // Construire la clause where pour la recherche
    const whereClause: any = {};
    
    if (query) {
      whereClause.OR = [
        { nom: { contains: query } },
        { description: { contains: query } }
      ];
    }
    
    if (obligatoire !== undefined) {
      whereClause.obligatoire = obligatoire;
    }
    
    if (generique !== undefined) {
      whereClause.generique = generique;
    }
    
    if (posteId) {
      whereClause.poste_id = posteId;
    }

    const formations = await prisma.formation.findMany({
      where: whereClause,
      include: {
        postes: true,
      },
      orderBy: {
        nom: 'asc',
      },
    });

    return NextResponse.json(formations);
  } catch (error) {
    console.error("Error searching formations:", error);
    return NextResponse.json({ error: "Impossible de récupérer les résultats de recherche des formations en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
