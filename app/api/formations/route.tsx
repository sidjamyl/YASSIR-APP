import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const formationCreateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères")
    .refine((val) => validator.isLength(val.trim(), { min: 1 }), {
      message: "Le nom ne peut pas être vide",
    }),
  
  description: z
    .string()
    .min(1, "La description est requise")
    .max(5000, "La description doit faire moins de 5000 caractères"),
  
  obligatoire: z.boolean({
    required_error: "Le champ obligatoire est requis",
    invalid_type_error: "Le champ obligatoire doit être un booléen",
  }),
  
  generique: z.boolean({
    required_error: "Le champ générique est requis",
    invalid_type_error: "Le champ générique doit être un booléen",
  }),
  
  type: z
    .enum(["interne", "externe"])
    .optional()
    .default("interne"),
  
  delai_validation: z
    .union([z.string(), z.number()])
    .optional()
    .refine((val) => {
      if (val === undefined) return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 365 });
    }, {
      message: "Le délai de validation doit être entre 1 et 365 jours",
    })
    .transform((val) => val === undefined ? 7 : (typeof val === 'number' ? val : parseInt(val, 10))),
  
  posteIds: z
    .array(z.number().int().positive())
    .optional()
    .default([]),
});

/**
 * @swagger
 * /api/formations:
 *   get:
 *     description: Récupère toutes les formations disponibles
 *     tags:
 *       - Formations
 *     responses:
 *       200:
 *         description: Liste de toutes les formations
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
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includePostes = url.searchParams.get("include") === "postes";
    
    const formations = await prisma.formation.findMany({
      include: {
        postes: includePostes ? {
          include: { poste: true }
        } : false
      }
    });
    
    return NextResponse.json(formations);
  } catch (error) {
    console.error("Error fetching formations:", error);
    return NextResponse.json({ error: "Impossible de récupérer la liste des formations en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/formations:
 *   post:
 *     description: Ajouter une nouvelle formation
 *     tags:
 *       - Formations
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nom
 *               - obligatoire
 *               - description
 *               - generique
 *             properties:
 *               nom:
 *                 type: string
 *                 example: "TypeScript Avancé"
 *               obligatoire:
 *                 type: boolean
 *                 example: false
 *               description:
 *                 type: string
 *                 example: "Formation sur les concepts avancés de TypeScript"
 *               generique:
 *                 type: boolean
 *                 example: true
 *               poste_id:
 *                 type: integer
 *                 nullable: true
 *                 example: 2
 *                 description: ID du poste associé (facultatif, requis si generique=false)
 *     responses:
 *       201:
 *         description: Formation créée avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 5
 *                 nom:
 *                   type: string
 *                   example: "TypeScript Avancé"
 *                 obligatoire:
 *                   type: boolean
 *                   example: false
 *                 description:
 *                   type: string
 *                   example: "Formation sur les concepts avancés de TypeScript"
 *                 generique:
 *                   type: boolean
 *                   example: true
 *                 poste_id:
 *                   type: integer
 *                   nullable: true
 *                   example: null
 *       400:
 *         description: Champs requis manquants ou incohérence dans les données
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Missing required fields or invalid data"
 *       404:
 *         description: Poste référencé non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Poste not found"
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
export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = formationCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][formations][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, description, obligatoire, generique, posteIds, type, delai_validation } = parsed.data;
    
    // Créer la formation
    const formation = await prisma.formation.create({
      data: {
        nom,
        description,
        obligatoire,
        generique,
        type,
        delai_validation,
      }
    });
    
    // Si des postes sont spécifiés et que la formation n'est pas générique
    if (!generique && posteIds.length > 0) {
      // Créer les relations avec les postes
      await prisma.formationPoste.createMany({
        data: posteIds.map((posteId: number) => ({
          formation_id: formation.id,
          poste_id: posteId
        }))
      });
    }
    
    return NextResponse.json(formation);
  } catch (error) {
    console.error("[API][formations][POST] Erreur:", error);
    return NextResponse.json({ error: "Impossible de créer la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
