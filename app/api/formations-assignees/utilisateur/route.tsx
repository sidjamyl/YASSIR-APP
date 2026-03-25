import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import validator from "validator";

/**
 * @swagger
 * /api/formations-assignees/utilisateur:
 *   get:
 *     description: Récupère les formations assignées à un utilisateur via des paramètres de requête
 *     tags:
 *       - Formations Assignées
 *     parameters:
 *       - in: query
 *         name: utilisateur_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'utilisateur
 *       - in: query
 *         name: statut
 *         schema:
 *           type: string
 *           enum: [non_faite, en_cours, completee]
 *         description: Filtrer par statut de formation (optionnel)
 *       - in: query
 *         name: mobilite_id
 *         schema:
 *           type: integer
 *         description: Filtrer par mobilité spécifique (optionnel)
 *       - in: query
 *         name: formation_id
 *         schema:
 *           type: integer
 *         description: Filtrer par identifiant de formation spécifique (optionnel)
 *     responses:
 *       200:
 *         description: Liste des formations assignées à l'utilisateur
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
 *                   formation_id:
 *                     type: integer
 *                     example: 3
 *                   mobilite_id:
 *                     type: integer
 *                     example: 2
 *                   date_assignation:
 *                     type: string
 *                     format: date-time
 *                     example: "2023-03-01T10:00:00Z"
 *                   statut:
 *                     type: string
 *                     enum: [non_faite, en_cours, completee]
 *                     example: "en_cours"
 *                   date_debut:
 *                     type: string
 *                     format: date-time
 *                     nullable: true
 *                     example: "2023-03-10T09:00:00Z"
 *                   date_fin:
 *                     type: string
 *                     format: date-time
 *                     nullable: true
 *                   competence_acquise:
 *                     type: boolean
 *                     example: false
 *                   valide_par_manager:
 *                     type: boolean
 *                     example: false
 *                   formation:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 3
 *                       nom:
 *                         type: string
 *                         example: "JavaScript Fondamentaux"
 *                       obligatoire:
 *                         type: boolean
 *                         example: true
 *                       description:
 *                         type: string
 *                         example: "Fondamentaux du langage JavaScript"
 *                       generique:
 *                         type: boolean
 *                         example: true
 *                   mobilite:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                         example: 2
 *                       poste:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: integer
 *                             example: 3
 *                           nom:
 *                             type: string
 *                             example: "Développeur Frontend"
 *       400:
 *         description: Paramètres invalides
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: string
 *                   example: "Missing required utilisateur_id parameter"
 *       404:
 *         description: Utilisateur non trouvé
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
export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const utilisateurIdStr = url.searchParams.get('utilisateur_id');
    const statut = url.searchParams.get('statut') as string | null;
    const mobiliteIdStr = url.searchParams.get('mobilite_id');
    const formationIdStr = url.searchParams.get('formation_id');

    // Validation avec Validator.js
    if (!utilisateurIdStr || !validator.isInt(utilisateurIdStr, { min: 1 })) {
      console.error("ID utilisateur invalide fourni:", utilisateurIdStr);
      return NextResponse.json(
        { error: "L'identifiant de l'employé est manquant ou invalide. Veuillez vous reconnecter ou sélectionner un employé depuis la liste." },
        { status: 400 }
      );
    }
    
    const utilisateurId = parseInt(utilisateurIdStr);
    
    // Validation des paramètres optionnels
    let mobiliteId: number | null = null;
    if (mobiliteIdStr) {
      if (!validator.isInt(mobiliteIdStr, { min: 1 })) {
        console.error("ID mobilité invalide fourni:", mobiliteIdStr);
        return NextResponse.json(
          { error: "L'identifiant de la mobilité est invalide. Veuillez sélectionner une mobilité valide depuis la liste." },
          { status: 400 }
        );
      }
      mobiliteId = parseInt(mobiliteIdStr);
    }
    
    let formationId: number | null = null;
    if (formationIdStr) {
      if (!validator.isInt(formationIdStr, { min: 1 })) {
        console.error("ID formation invalide fourni:", formationIdStr);
        return NextResponse.json(
          { error: "L'identifiant de la formation est invalide. Veuillez sélectionner une formation valide depuis la liste." },
          { status: 400 }
        );
      }
      formationId = parseInt(formationIdStr);
    }

    // Verify user exists
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: utilisateurId },
    });

    if (!utilisateur) {
      return NextResponse.json(
        { error: "L'utilisateur demandé n'existe pas ou a été supprimé. Veuillez vérifier votre sélection." },
        { status: 404 }
      );
    }

    // Build where clause with filters
    const whereClause: any = {
      utilisateur_id: utilisateurId,
    };

    if (statut) {
      // Validate statut is one of the enum values
      if (!["non_faite", "en_cours", "completee"].includes(statut)) {
        return NextResponse.json(
          { error: "La valeur du statut fournie est invalide. Les valeurs acceptées sont : non_faite, en_cours, completee." },
          { status: 400 }
        );
      }
      whereClause.statut = statut;
    }

    if (mobiliteId) {
      whereClause.mobilite_id = mobiliteId;
    }

    if (formationId) {
      whereClause.formation_id = formationId;
    }

    // Get all formations assignées with formation details
    const formationsAssignees = await prisma.formationAssignee.findMany({
      where: whereClause,
      include: {
        formation: true,
        mobilite: {
          include: {
            poste: true,
          },
        },
      },
      orderBy: {
        date_assignation: 'desc',
      },
    });

    return NextResponse.json(formationsAssignees);
  } catch (error) {
    console.error("Error fetching user formations:", error);
    return NextResponse.json({ error: "Impossible de récupérer les formations de l'utilisateur en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
