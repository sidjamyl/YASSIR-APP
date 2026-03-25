import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const mobiliteCreateSchema = z.object({
  utilisateur_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID utilisateur doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  poste_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID poste doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  date_debut: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de début invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  date_fin: z
    .string()
    .optional()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "Format de date de fin invalide (ISO 8601 requis)",
    })
    .transform((val) => val ? new Date(val) : null),
  
  raison: z
    .enum(["mutation", "promotion", "retrogradation", "reconversion", "premier_poste"])
    .optional()
    .default("premier_poste"),
});

/**
 * @swagger
 * /api/mobilites:
 *   post:
 *     description: Ajouter une nouvelle mobilité pour un utilisateur
 *     tags:
 *       - Mobilités
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - utilisateur_id
 *               - poste_id
 *               - date_debut
 *             properties:
 *               utilisateur_id:
 *                 type: integer
 *                 example: 1
 *               poste_id:
 *                 type: integer
 *                 example: 3
 *               date_debut:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-06-01T09:00:00Z"
 *     responses:
 *       201:
 *         description: Mobilité créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 5
 *                 utilisateur_id:
 *                   type: integer
 *                   example: 1
 *                 poste_id:
 *                   type: integer
 *                   example: 3
 *                 date_debut:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-06-01T09:00:00Z"
 *                 date_fin:
 *                   type: string
 *                   format: date-time
 *                   nullable: true
 *                 cachet_id:
 *                   type: integer
 *                   nullable: true
 *       400:
 *         description: Champs requis manquants
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Missing required fields"
 *       404:
 *         description: Utilisateur ou poste non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Utilisateur not found"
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
// POST /mobilites - Ajouter une nouvelle mobilité
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = mobiliteCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][mobilites][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { utilisateur_id, poste_id, date_debut, date_fin, raison } = parsed.data;

    // Verify utilisateur exists
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: utilisateur_id },
    });
    if (!utilisateur) {
      return NextResponse.json(
        { error: "L'employé sélectionné n'existe pas ou a été supprimé. Veuillez en choisir un autre." },
        { status: 404 }
      );
    }

    // Verify poste exists
    const poste = await prisma.poste.findUnique({
      where: { id: poste_id },
    });
    if (!poste) {
      return NextResponse.json({ error: "Le poste sélectionné n'existe pas ou a été supprimé. Veuillez en choisir un autre." }, { status: 404 });
    }

    // Check if there's an active mobility for this user and close it
    const activeMobilite = await prisma.mobilite.findFirst({
      where: {
        utilisateur_id,
        date_fin: null,
      },
    });

    if (activeMobilite) {
      await prisma.mobilite.update({
        where: { id: activeMobilite.id },
        data: { date_fin: date_debut },
      });
    }

    // Create new mobility with raison field included
    const mobilite = await prisma.mobilite.create({
      data: {
        utilisateur_id,
        poste_id,
        date_debut,
        date_fin,
        raison,
      },
      include: {
        poste: true,
      },
    });

    return NextResponse.json(mobilite, { status: 201 });
  } catch (error) {
    console.error("Error creating mobilité:", error);
    return NextResponse.json({ error: "Impossible de créer la mobilité en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}

// GET /mobilites - Récupérer toutes les mobilités
/** 
@swagger 
  * /api/mobilites:
  *   get:
  *     description: Récupérer toutes les mobilités
  *     tags:
  *       - Mobilités
  *     responses:
  *       200:
  *         description: Liste des mobilités récupérée avec succès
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
  *                   utilisateur_id:
  *                     type: integer
  *                     example: 1
  *                   poste_id:
  *                     type: integer
  *                     example: 3
  *                   date_debut:
  *                     type: string
  *                     format: date-time
  *                     example: "2023-06-01T09:00:00Z"
  *                   date_fin:
  *                     type: string
  *                     format: date-time
  *                     nullable: true
  *                   cachet_id:
  *                     type: integer
  *                     nullable: true
  *       500:
  *         description: Erreur serveur
  */
export async function GET(request: NextRequest) {
  try {
    const mobilites = await prisma.mobilite.findMany({
      include: {
        poste: true,
      },
    });

    return NextResponse.json(mobilites);
  } catch (error) {
    console.error("Error fetching mobilités:", error);
    return NextResponse.json({ error: "Impossible de récupérer les mobilités en raison d'une erreur technique. Veuillez réessayer." }, { status: 500 });
  }
}
