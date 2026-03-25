import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const droitAccesCreateSchema = z.object({
  peut_voir_tous_les_passeports: z.boolean().optional().default(false),
  peut_ajouter_formation: z.boolean().optional().default(false),
  peut_valider_formations: z.boolean().optional().default(false),
  peut_modifier_mobilite: z.boolean().optional().default(false),
  peut_assigner_formation: z.boolean().optional().default(false),
  peut_voir_stats_globale: z.boolean().optional().default(false),
});

/**
 * @swagger
 * /api/droits-acces:
 *   get:
 *     description: Récupérer tous les droits d'accès
 *     tags:
 *       - Droits d'accès
 *     responses:
 *       200:
 *         description: Liste de tous les droits d'accès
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
 *                   peut_voir_tous_les_passeports:
 *                     type: boolean
 *                     example: true
 *                   peut_ajouter_formation:
 *                     type: boolean
 *                     example: true
 *                   peut_valider_formations:
 *                     type: boolean
 *                     example: false
 *                   peut_modifier_mobilite:
 *                     type: boolean
 *                     example: true
 *                   peut_assigner_formation:
 *                     type: boolean
 *                     example: true
 *                   peut_voir_stats_globale:
 *                     type: boolean
 *                     example: false
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal Server Error"
 */
export async function GET() {
  try {
    const droitsAcces = await prisma.droitAcces.findMany();
    return NextResponse.json(droitsAcces);
  } catch (error) {
    console.error("Error fetching droits d'accès:", error);
    return NextResponse.json({ error: "Impossible de récupérer la liste des droits d'accès en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/droits-acces:
 *   post:
 *     description: Créer un nouveau droit d'accès
 *     tags:
 *       - Droits d'accès
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               peut_voir_tous_les_passeports:
 *                 type: boolean
 *                 example: true
 *               peut_ajouter_formation:
 *                 type: boolean
 *                 example: true
 *               peut_valider_formations:
 *                 type: boolean
 *                 example: false
 *               peut_modifier_mobilite:
 *                 type: boolean
 *                 example: true
 *               peut_assigner_formation:
 *                 type: boolean
 *                 example: true
 *               peut_voir_stats_globale:
 *                 type: boolean
 *                 example: false
 *     responses:
 *       201:
 *         description: Droit d'accès créé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 2
 *                 peut_voir_tous_les_passeports:
 *                   type: boolean
 *                   example: true
 *                 peut_ajouter_formation:
 *                   type: boolean
 *                   example: true
 *                 peut_valider_formations:
 *                   type: boolean
 *                   example: false
 *                 peut_modifier_mobilite:
 *                   type: boolean
 *                   example: true
 *                 peut_assigner_formation:
 *                   type: boolean
 *                   example: true
 *                 peut_voir_stats_globale:
 *                   type: boolean
 *                   example: false
 *       500:
 *         description: Erreur serveur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Internal Server Error"
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = droitAccesCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][droits-acces][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      peut_voir_tous_les_passeports,
      peut_ajouter_formation,
      peut_valider_formations,
      peut_modifier_mobilite,
      peut_assigner_formation,
      peut_voir_stats_globale,
    } = parsed.data;
    
    // Create a new droit d'accès
    const droitAcces = await prisma.droitAcces.create({
      data: {
        peut_voir_tous_les_passeports,
        peut_ajouter_formation,
        peut_valider_formations,
        peut_modifier_mobilite,
        peut_assigner_formation,
        peut_voir_stats_globale,
      },
    });

    return NextResponse.json(droitAcces, { status: 201 });
  } catch (error) {
    console.error("Error creating droit d'accès:", error);
    return NextResponse.json({ error: "Impossible de créer le droit d'accès en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
