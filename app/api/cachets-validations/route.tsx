import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const cachetValidationCreateSchema = z.object({
  mobilite_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID mobilité doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  valide_par: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du validateur doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  date_validation: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de validation invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  commentaire: z
    .string()
    .max(5000, "Le commentaire doit faire moins de 5000 caractères")
    .optional()
    .default(""),
});

/**
 * @swagger
 * /api/cachets-validations:
 *   post:
 *     description: Ajouter un cachet de validation pour une mobilité
 *     tags:
 *       - Cachets de Validation
 *       - Mobilités
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - mobilite_id
 *               - valide_par
 *               - date_validation
 *             properties:
 *               mobilite_id:
 *                 type: integer
 *                 example: 2
 *               valide_par:
 *                 type: integer
 *                 example: 5
 *               date_validation:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-06-15T14:00:00Z"
 *               commentaire:
 *                 type: string
 *                 example: "Mobilité validée suite à l'évaluation des compétences"
 *     responses:
 *       201:
 *         description: Cachet de validation créé et mobilité mise à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 cachet:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 3
 *                     mobilite_id:
 *                       type: integer
 *                       example: 2
 *                     valide_par:
 *                       type: integer
 *                       example: 5
 *                     date_validation:
 *                       type: string
 *                       format: date-time
 *                       example: "2023-06-15T14:00:00Z"
 *                     commentaire:
 *                       type: string
 *                       example: "Mobilité validée suite à l'évaluation des compétences"
 *                 mobilite:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: integer
 *                       example: 2
 *                     utilisateur_id:
 *                       type: integer
 *                       example: 1
 *                     poste_id:
 *                       type: integer
 *                       example: 3
 *                     date_debut:
 *                       type: string
 *                       format: date-time
 *                       example: "2023-05-01T09:00:00Z"
 *                     date_fin:
 *                       type: string
 *                       format: date-time
 *                       nullable: true
 *                     cachet_id:
 *                       type: integer
 *                       example: 3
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
 *         description: Mobilité ou validateur non trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Mobilité not found"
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
    const parsed = cachetValidationCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][cachets-validations][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { mobilite_id, valide_par, date_validation, commentaire } = parsed.data;

    // Verify mobilité exists
    const mobilite = await prisma.mobilite.findUnique({
      where: { id: mobilite_id },
    });
    if (!mobilite) {
      return NextResponse.json({ error: "La mobilité demandée n'existe pas ou a été supprimée. Veuillez actualiser la page." }, { status: 404 });
    }

    // Verify validateur exists
    const validateur = await prisma.utilisateur.findUnique({
      where: { id: valide_par },
    });
    if (!validateur) {
      return NextResponse.json(
        { error: "Le validateur spécifié n'existe pas ou a été supprimé. Veuillez sélectionner un autre validateur." },
        { status: 404 }
      );
    }

    // Start a transaction to ensure both operations succeed or fail together
    const [cachet, updatedMobilite] = await prisma.$transaction([
      // Create the cachet
      prisma.cachetValidation.create({
        data: {
          mobilite_id,
          valide_par,
          date_validation,
          commentaire,
        },
      }),
      // Update the mobilité to reference this cachet
      prisma.mobilite.update({
        where: { id: mobilite_id },
        data: {
          cachet_id: { set: undefined },  // Will be set in the next step with the new ID
        },
      }),
    ]);

    // Now update the mobilité with the new cachet ID
    const finalMobilite = await prisma.mobilite.update({
      where: { id: mobilite_id },
      data: {
        cachet_id: cachet.id,
      },
    });

    return NextResponse.json(
      { cachet, mobilite: finalMobilite },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating cachet validation:", error);
    return NextResponse.json({ error: "Impossible de créer le cachet de validation en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
