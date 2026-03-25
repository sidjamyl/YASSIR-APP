import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const validationSchema = z.object({
  competence_acquise: z.enum(["en_attente", "validee", "rejetee"]).optional(),
  valide_par_manager: z.enum(["en_attente", "validee", "rejetee"]).optional(),
});

const assignFormationSchema = z.object({
  utilisateur_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID utilisateur doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  session_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID session doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
});

/**
 * @swagger
 * /api/formations-assignees/{id}/valider:
 *   patch:
 *     description: Mettre à jour le statut d'une formation assignée
 *     tags:
 *       - Formations Assignées
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la formation assignée
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               statut:
 *                 type: string
 *                 enum: [non_faite, en_cours, completee]
 *                 example: "completee"
 *               date_debut:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-05-01T09:00:00Z"
 *               date_fin:
 *                 type: string
 *                 format: date-time
 *                 example: "2023-05-15T17:00:00Z"
 *               competence_acquise:
 *                 type: boolean
 *                 example: true
 *               valide_par_manager:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       200:
 *         description: Formation assignée mise à jour avec succès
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
 *                   example: 2
 *                 formation_id:
 *                   type: integer
 *                   example: 3
 *                 mobilite_id:
 *                   type: integer
 *                   example: 4
 *                 date_assignation:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-03-15T10:00:00Z"
 *                 statut:
 *                   type: string
 *                   enum: [non_faite, en_cours, completee]
 *                   example: "completee"
 *                 date_debut:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-05-01T09:00:00Z"
 *                 date_fin:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-05-15T17:00:00Z"
 *                 competence_acquise:
 *                   type: boolean
 *                   example: true
 *                 valide_par_manager:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: ID invalide ou valeur de statut invalide
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid ID"
 *       404:
 *         description: Formation assignée non trouvée
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Formation assignée not found"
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
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json(
        { error: "L'identifiant de la formation assignée est invalide. Vérifiez votre sélection et réessayez." },
        { status: 400 }
      );
    }

    const body = await request.json();
    
    // Validation Zod
    const parsed = validationSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][formations-assignees][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { competence_acquise, valide_par_manager } = parsed.data;

    const formationAssignee = await prisma.formationAssignee.findUnique({
      where: { id }
    });

    if (!formationAssignee) {
      return NextResponse.json(
        { error: "La formation assignée demandée n'existe pas ou a été supprimée." },
        { status: 404 }
      );
    }

    const updatedFormationAssignee = await prisma.formationAssignee.update({
      where: { id },
      data: {
        competence_acquise: competence_acquise ?? undefined,
        valide_par_manager: valide_par_manager ?? undefined,
      }
    });

    return NextResponse.json(updatedFormationAssignee);
  } catch (error) {
    console.error("Error validating formation:", error);
    return NextResponse.json(
      { error: "Impossible de valider la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/formations-assignees:
 *   post:
 *     description: Assigner une formation à un utilisateur
 *     tags:
 *       - Formations Assignées
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               utilisateur_id:
 *                 type: integer
 *                 example: 2
 *               session_id:
 *                 type: integer
 *                 example: 1
 *     responses:
 *       201:
 *         description: Formation assignée créée avec succès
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
 *                   example: 2
 *                 formation_id:
 *                   type: integer
 *                   example: 3
 *                 mobilite_id:
 *                   type: integer
 *                   example: 4
 *                 date_assignation:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-03-15T10:00:00Z"
 *                 statut:
 *                   type: string
 *                   enum: [non_faite, en_cours, completee]
 *                   example: "non_faite"
 *                 date_debut:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-05-01T09:00:00Z"
 *                 date_fin:
 *                   type: string
 *                   format: date-time
 *                   example: "2023-05-15T17:00:00Z"
 *                 competence_acquise:
 *                   type: string
 *                   enum: [en_attente, validee, rejetee]
 *                   example: "en_attente"
 *                 valide_par_manager:
 *                   type: string
 *                   enum: [en_attente, validee, rejetee]
 *                   example: "en_attente"
 *       400:
 *         description: Données de demande invalides
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Invalid request data"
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
    const parsed = assignFormationSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][formations-assignees][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { utilisateur_id, session_id } = parsed.data;

    const inscription = await prisma.sessionInscription.findUnique({
      where: { id: session_id },
      include: {
        session: {
          include: {
            formation: true
          }
        }
      }
    });

    if (!inscription) {
      return NextResponse.json(
        { error: "L'inscription demandée n'existe pas ou a été supprimée. Veuillez vérifier votre sélection." },
        { status: 404 }
      );
    }

    const currentMobilite = await prisma.mobilite.findFirst({
      where: {
        utilisateur_id,
        date_debut: { lte: new Date() },
        date_fin: { gte: new Date() }
      }
    });

    if (!currentMobilite) {
      return NextResponse.json(
        { error: "Aucune mobilité active n'a été trouvée pour cet utilisateur. Veuillez vérifier que l'utilisateur possède bien une mobilité en cours." },
        { status: 404 }
      );
    }

    // Création de la formation assignée
    const formationAssignee = await prisma.formationAssignee.create({
      data: {
        utilisateur_id: inscription.utilisateur_id,
        formation_id: inscription.session.formation_id,
        mobilite_id: currentMobilite.id,
        session_id: inscription.session_id,
        date_assignation: new Date(),
        statut: "non_faite",
        date_debut: inscription.session.date_debut,
        date_fin: inscription.session.date_fin,
        competence_acquise: "en_attente",
        valide_par_manager: "en_attente",
      },
    });

    return NextResponse.json(formationAssignee, { status: 201 });
  } catch (error) {
    console.error("Error assigning formation:", error);
    return NextResponse.json(
      { error: "Impossible d'assigner la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." },
      { status: 500 }
    );
  }
}
