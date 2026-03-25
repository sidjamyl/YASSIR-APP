import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";
import { sessionSupportDocumentMetadataSelect } from "@/lib/training-documents";

// --- Schémas de validation Zod ---
const sessionUpdateSchema = z.object({
  formation_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID de formation doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10))
    .optional(),
  
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères")
    .optional(),
  
  date_debut: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de début invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val))
    .optional(),
  
  date_fin: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de fin invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val))
    .optional(),
  
  date_ouverture_inscription: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date d'ouverture invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val))
    .optional(),
  
  date_fermeture_inscription: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de fermeture invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val))
    .optional(),
  
  quota: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 1000 });
    }, {
      message: "Le quota doit être entre 1 et 1000",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10))
    .optional(),
  
  duree: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 365 });
    }, {
      message: "La durée doit être entre 1 et 365 jours",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10))
    .optional(),
  
  lieu: z.string().max(200, "Le lieu doit faire moins de 200 caractères").optional(),
  
  description: z.string().max(5000, "La description doit faire moins de 5000 caractères").optional(),
  
  statut: z.enum(["planifiee", "en_cours", "terminee", "annulee"]).optional(),
  
  siege_id: z
    .union([z.string(), z.number()])
    .optional()
    .refine((val) => {
      if (val === undefined) return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du siège doit être un entier positif",
    })
    .transform((val) => {
      if (val === undefined) return undefined;
      return typeof val === 'number' ? val : parseInt(val, 10);
    }),
  
  partenaire_id: z
    .union([z.string(), z.number(), z.null()])
    .nullable()
    .optional()
    .refine((val) => {
      if (val === null || val === undefined || val === "none") return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du partenaire doit être un entier positif",
    })
    .transform((val) => {
      if (val === null || val === undefined || val === "none") return null;
      return typeof val === 'number' ? val : parseInt(val, 10);
    }),
  
  delai_validation: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 365 });
    }, {
      message: "Le délai de validation doit être entre 1 et 365 jours",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10))
    .optional(),
  
  budget: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isFloat(strVal, { min: 0 });
    }, {
      message: "Le budget doit être un nombre positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseFloat(val))
    .optional(),
});

/**
 * @swagger
 * /api/sessions/{id}:
 *   get:
 *     description: Récupère les détails d'une session spécifique
 *     tags:
 *       - Sessions
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la session
 *     responses:
 *       200:
 *         description: Détails de la session
 *       404:
 *         description: Session non trouvée
 *       500:
 *         description: Erreur serveur
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;

  try {
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant de la session est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    const session = await prisma.session.findUnique({
      where: { id },
      include: {
        formation: true,
        siege: true,
        inscriptions: {
          include: {
            utilisateur: true,
          },
        },
        partenaire: true,
        formation_assignees: true,
        support_documents: {
          select: sessionSupportDocumentMetadataSelect,
          orderBy: { uploaded_at: "desc" },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "La session demandée n'existe pas ou a été supprimée. Veuillez vérifier votre sélection." }, { status: 404 });
    }

    return NextResponse.json(session);
  } catch (error) {
    console.error("Error fetching session:", error);
    return NextResponse.json({ error: "Impossible de récupérer les détails de la session en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/sessions/{id}:
 *   patch:
 *     description: Mise à jour d'une session existante
 *     tags:
 *       - Sessions
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la session
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nom:
 *                 type: string
 *               date_debut:
 *                 type: string
 *                 format: date-time
 *               date_fin:
 *                 type: string
 *                 format: date-time
 *               date_ouverture_inscription:
 *                 type: string
 *                 format: date-time
 *               date_fermeture_inscription:
 *                 type: string
 *                 format: date-time
 *               quota:
 *                 type: integer
 *               lieu:
 *                 type: string
 *               description:
 *                 type: string
 *               statut:
 *                 type: string
 *                 enum: [planifiee, en_cours, terminee, annulee]
 *     responses:
 *       200:
 *         description: Session mise à jour avec succès
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Session non trouvée
 *       500:
 *         description: Erreur serveur
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    if (isNaN(id)) {
      return NextResponse.json({ error: "L'identifiant de la session est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }

    // Vérifier que la session existe
    const existingSession = await prisma.session.findUnique({
      where: { id },
    });

    if (!existingSession) {
      return NextResponse.json({ error: "La session demandée n'existe pas ou a été supprimée. Veuillez vérifier votre sélection." }, { status: 404 });
    }

    const body = await request.json();
    const {
      nom,
      date_debut,
      date_fin,
      date_ouverture_inscription,
      date_fermeture_inscription,
      quota,
      lieu,
      description,
      statut,
      duree,
      budget_ht,
      budget_ttc,
      partenaire_id,
      delai_validation,
      nom_formateur,
      imputable_taxe,
    } = body;

    // Préparer les données à mettre à jour
    const updateData: any = {};
    if (nom !== undefined) updateData.nom = nom;
    if (lieu !== undefined) updateData.lieu = lieu;
    if (description !== undefined) updateData.description = description;
    if (quota !== undefined) updateData.quota = quota;
    if (statut !== undefined) {
      if (!["planifiee", "en_cours", "terminee", "annulee"].includes(statut)) {
        return NextResponse.json({ error: "Le statut fourni est invalide. Les valeurs acceptées sont : planifiee, en_cours, terminee, annulee." }, { status: 400 });
      }
      updateData.statut = statut;
    }
    if (budget_ht !== undefined) updateData.budget_ht = budget_ht;
    if (budget_ttc !== undefined) updateData.budget_ttc = budget_ttc;
    if (delai_validation !== undefined) updateData.delai_validation = delai_validation;
    
    if (partenaire_id !== undefined) {
      updateData.partenaire_id = partenaire_id === null || partenaire_id === "none" ? null : partenaire_id;
    }
    if (nom_formateur !== undefined) updateData.nom_formateur = nom_formateur || null;
    if (imputable_taxe !== undefined) updateData.imputable_taxe = Boolean(imputable_taxe);

    // Traiter les dates si elles sont fournies
    let dateDebut = existingSession.date_debut;
    let dateFin = existingSession.date_fin;
    let dateOuvertureInscription = existingSession.date_ouverture_inscription;
    let dateFermetureInscription = existingSession.date_fermeture_inscription;

    if (date_debut) {
      dateDebut = new Date(date_debut);
      updateData.date_debut = dateDebut;
    }

    if (date_fin) {
      dateFin = new Date(date_fin);
      updateData.date_fin = dateFin;
    }

    if (date_ouverture_inscription) {
      dateOuvertureInscription = new Date(date_ouverture_inscription);
      updateData.date_ouverture_inscription = dateOuvertureInscription;
    }

    if (date_fermeture_inscription) {
      dateFermetureInscription = new Date(date_fermeture_inscription);
      updateData.date_fermeture_inscription = dateFermetureInscription;
    }

    // Gérer la durée effective de formation
    let sessionDuree = existingSession.durée || 1;

    if (duree !== undefined) {
      if (duree < 1) {
        return NextResponse.json({ error: "La durée effective doit être d'au moins 1 jour" }, { status: 400 });
      }
      sessionDuree = duree;
      updateData.durée = sessionDuree;
    }

    // Vérifier que la période totale est au moins égale à la durée effective
    const periodeJours = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));
    if (periodeJours < sessionDuree) {
      return NextResponse.json(
        {
          error: "La période totale de la session doit être au moins égale à sa durée effective",
        },
        { status: 400 }
      );
    }

    // Validation des dates
    if ((date_debut || date_fin) && dateDebut >= dateFin) {
      return NextResponse.json({ error: "La date de fin doit être postérieure à la date de début" }, { status: 400 });
    }

    if ((date_ouverture_inscription || date_fermeture_inscription) &&
        dateOuvertureInscription >= dateFermetureInscription) {
      return NextResponse.json(
        {
          error: "La date de fermeture des inscriptions doit être postérieure à la date d'ouverture",
        },
        { status: 400 }
      );
    }

    // Vérifier que la date d'ouverture est avant le début de la session
    if ((date_ouverture_inscription || date_debut) &&
        dateOuvertureInscription > dateDebut) {
      return NextResponse.json(
        {
          error: "La date d'ouverture des inscriptions doit être antérieure à la date de début de la session",
        },
        { status: 400 }
      );
    }

    // Calculer la date limite pour les inscriptions (date de fin - durée)
    // Cette date représente le dernier jour où les participants peuvent s'inscrire
    // afin d'avoir le temps de suivre la formation complète
    const dateLimiteInscription = new Date(dateFin);
    dateLimiteInscription.setDate(dateFin.getDate() - sessionDuree);

    // Vérifier que la date de fermeture des inscriptions est antérieure à (date de fin - durée)
    if ((date_fermeture_inscription || date_fin || duree) &&
        dateFermetureInscription > dateLimiteInscription) {
      return NextResponse.json(
        {
          error: `La date de fermeture des inscriptions doit être au plus tard ${sessionDuree} jours avant la fin de la session (le ${dateLimiteInscription.toLocaleDateString()})`,
          dateLimiteInscription: dateLimiteInscription.toISOString(),
        },
        { status: 400 }
      );
    }

    const updatedSession = await prisma.session.update({
      where: { id },
      data: updateData,
      include: {
        formation: true,
        inscriptions: {
          include: {
            utilisateur: true,
          },
        },
        partenaire : true,
        support_documents: {
          select: sessionSupportDocumentMetadataSelect,
          orderBy: { uploaded_at: "desc" },
        },
      },
    });

    // Propager les changements de dates aux formations assignées non commencées
    if (date_debut || date_fin) {
      const formationUpdateData: any = {};
      if (date_debut) formationUpdateData.date_debut = dateDebut;
      if (date_fin) formationUpdateData.date_fin = dateFin;

      await prisma.formationAssignee.updateMany({
        where: {
          session_id: id,
          statut: "non_faite",
        },
        data: formationUpdateData,
      });
    }

    return NextResponse.json(updatedSession);
  } catch (error) {
    console.error("Error updating session:", error);
    return NextResponse.json({ error: "Impossible de mettre à jour la session en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/sessions/{id}:
 *   delete:
 *     description: Supprime une session
 *     tags:
 *       - Sessions
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la session
 *     responses:
 *       204:
 *         description: Session supprimée avec succès
 *       404:
 *         description: Session non trouvée
 *       500:
 *         description: Erreur serveur
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idStr } = await params;
  const id = parseInt(idStr);

  try {
    if (isNaN(id)) {
      return NextResponse.json({ error: "L'identifiant de la session est invalide. Vérifiez votre sélection et réessayez." }, { status: 400 });
    }

    // Vérifier que la session existe
    const session = await prisma.session.findUnique({
      where: { id },
    });

    if (!session) {
      return NextResponse.json({ error: "La session demandée n'existe pas ou a été supprimée. Veuillez vérifier votre sélection." }, { status: 404 });
    }

    // Supprimer la session (les inscriptions seront supprimées en cascade)
    await prisma.session.delete({
      where: { id },
    });

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting session:", error);
    return NextResponse.json({ error: "Impossible de supprimer la session en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}
