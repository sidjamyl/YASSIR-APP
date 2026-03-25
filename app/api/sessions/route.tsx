import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";
import { sessionSupportDocumentMetadataSelect } from "@/lib/training-documents";

// --- Schémas de validation Zod ---
const sessionCreateSchema = z.object({
  formation_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID de formation doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères"),
  
  date_debut: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de début invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  date_fin: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de fin invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  date_ouverture_inscription: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date d'ouverture invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  date_fermeture_inscription: z
    .string()
    .refine((val) => validator.isISO8601(val), {
      message: "Format de date de fermeture invalide (ISO 8601 requis)",
    })
    .transform((val) => new Date(val)),
  
  quota: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 1000 });
    }, {
      message: "Le quota doit être entre 1 et 1000",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  duree: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1, max: 365 });
    }, {
      message: "La durée doit être entre 1 et 365 jours",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  lieu: z.string().max(200, "Le lieu doit faire moins de 200 caractères").optional(),
  
  description: z.string().max(5000, "La description doit faire moins de 5000 caractères").optional(),
  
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
    .transform((val) => val === undefined ? undefined : (typeof val === 'number' ? val : parseInt(val, 10))),
  
  siege_id: z
    .union([z.string(), z.number()])
    .optional()
    .default(1)
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID du siège doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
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
      
  budget_ht: z
    .union([z.string(), z.number()])
    .optional()
    .refine((val) => {
      if (val === undefined || val === null) return true;
      const strVal = val.toString();
      return validator.isFloat(strVal, { min: 0 });
    }, {
      message: "Le budget HT doit être un nombre positif",
    })
    .transform((val) => val === undefined || val === null ? null : (typeof val === 'number' ? val : parseFloat(val))),
    
  budget_ttc: z
    .union([z.string(), z.number()])
    .optional()
    .refine((val) => {
      if (val === undefined || val === null) return true;
      const strVal = val.toString();
      return validator.isFloat(strVal, { min: 0 });
    }, {
      message: "Le budget TTC doit être un nombre positif",
    })
    .transform((val) => val === undefined || val === null ? null : (typeof val === 'number' ? val : parseFloat(val))),

  nom_formateur: z
    .string()
    .max(200, "Le nom du formateur doit faire moins de 200 caractères")
    .optional()
    .nullable()
    .transform((val) => val?.trim() || null),

  imputable_taxe: z
    .boolean()
    .optional()
    .default(false),
});

const sessionUpdateSchema = sessionCreateSchema.partial();

// Fonction utilitaire pour déterminer le statut
function computeSessionStatut(session: any) {
  const now = new Date();
  const debut = new Date(session.date_debut);
  const fin = new Date(session.date_fin);

  if (now < debut) return "planifiee";
  if (now >= debut && now <= fin) return "en_cours";
  if (now > fin) return "terminee";
  return session.statut || "planifiee";
}

export async function GET(request: NextRequest) {
  const sessions = await prisma.session.findMany({
    include: {
      formation: true,
      inscriptions: true,
      partenaire: true, // Ajout du partenaire à l'include
      support_documents: {
        select: sessionSupportDocumentMetadataSelect,
        orderBy: { uploaded_at: "desc" },
      },
    },
    orderBy: { date_debut: "asc" },
  });

  // Met à jour le statut en base si besoin
  await Promise.all(
    sessions.map(async (session) => {
      const newStatut = computeSessionStatut(session);
      if (session.statut !== newStatut) {
        await prisma.session.update({
          where: { id: session.id },
          data: { statut: newStatut },
        });
      }
    })
  );

  // Retourne les sessions avec le statut à jour
  const updatedSessions = sessions.map((session) => ({
    ...session,
    statut: computeSessionStatut(session),
  }));

  return NextResponse.json(updatedSessions);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = sessionCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][sessions][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      formation_id,
      nom,
      date_debut: dateDebut,
      date_fin: dateFin,
      date_ouverture_inscription: dateOuvertureInscription,
      date_fermeture_inscription: dateFermetureInscription,
      quota,
      duree,
      lieu,
      description,
      delai_validation,
      siege_id,
      partenaire_id,
      budget_ht,
      budget_ttc,
      nom_formateur,
      imputable_taxe
    } = parsed.data;

    
    // 1. La date de fin doit être postérieure à la date de début
    if (dateDebut >= dateFin) {
      return NextResponse.json(
        { error: "La date de fin doit être postérieure à la date de début" },
        { status: 400 }
      );
    }
    
    // Vérifier que la période totale est au moins égale à la durée effective
    const periodeJours = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));
    if (periodeJours < duree) {
      return NextResponse.json(
        { error: "La période totale de la session doit être au moins égale à sa durée effective" },
        { status: 400 }
      );
    }
    
    // 2. La date d'ouverture des inscriptions doit être antérieure à la date de fermeture
    if (dateOuvertureInscription >= dateFermetureInscription) {
      return NextResponse.json(
        { error: "La date d'ouverture des inscriptions doit être antérieure à la date de fermeture" },
        { status: 400 }
      );
    }
    
    // 3. La date d'ouverture des inscriptions doit être antérieure à la date de début de session
    if (dateOuvertureInscription > dateDebut) {
      return NextResponse.json(
        { error: "La date d'ouverture des inscriptions doit être antérieure à la date de début de la session" },
        { status: 400 }
      );
    }
    
    // 4. Calculer la date limite pour les inscriptions (date de fin - durée)
    // Cette date représente le dernier jour où les participants peuvent s'inscrire
    // afin d'avoir le temps de suivre la formation complète
    const dateLimiteInscription = new Date(dateFin);
    dateLimiteInscription.setDate(dateFin.getDate() - duree);
    
    // 5. Vérifier que la date de fermeture des inscriptions est antérieure à (date de fin - durée)
    if (dateFermetureInscription > dateLimiteInscription) {
      return NextResponse.json({
        error: `La date de fermeture des inscriptions doit être au plus tard ${duree} jours avant la fin de la session (le ${dateLimiteInscription.toLocaleDateString()})`,
        dateLimiteInscription: dateLimiteInscription.toISOString()
      }, { status: 400 });
    }

    const newSession = await prisma.session.create({
      data: {
        formation_id,
        nom,
        date_debut: dateDebut,
        date_fin: dateFin,
        date_ouverture_inscription: dateOuvertureInscription,
        date_fermeture_inscription: dateFermetureInscription,
        quota,
        lieu: lieu || null,
        description: description || null,
        statut: "planifiee",
        durée: duree,
        delai_validation,
        siege_id,
        partenaire_id,
        budget_ht,
        budget_ttc,
        nom_formateur,
        imputable_taxe,
      },
      include: {
        partenaire: true,
        formation: true,
        siege: true,
        support_documents: {
          select: sessionSupportDocumentMetadataSelect,
          orderBy: { uploaded_at: "desc" },
        },
      }
    });

    return NextResponse.json(newSession);
  } catch (error) {
    console.error("Error creating session:", error);
    return NextResponse.json(
      { error: "Impossible de créer la session en raison d'une erreur technique. Veuillez réessayer dans quelques instants." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Validation des données
    if (body.date_debut && body.date_fin) {
      const dateDebut = new Date(body.date_debut);
      const dateFin = new Date(body.date_fin);
      
      // 1. La date de fin doit être postérieure à la date de début
      if (dateDebut >= dateFin) {
        return NextResponse.json(
          { error: "La date de fin doit être postérieure à la date de début" },
          { status: 400 }
        );
      }
      
      // Vérifier que la période totale est au moins égale à la durée effective
      const periodeJours = Math.ceil((dateFin.getTime() - dateDebut.getTime()) / (1000 * 60 * 60 * 24));
      if (periodeJours < body.duree) {
        return NextResponse.json(
          { error: "La période totale de la session doit être au moins égale à sa durée effective" },
          { status: 400 }
        );
      }
    }
    
    const {
      partenaire_id,
      formation_id,
      nom,
      date_debut,
      date_fin,
      date_ouverture_inscription,
      date_fermeture_inscription,
      quota,
      lieu,
      description,
      duree,
      statut,
      siege_id,
      delai_validation,
      budget_ht,
      budget_ttc,
      nom_formateur,
      imputable_taxe,
    } = body;

    const session = await prisma.session.update({
      where: { id: Number(id) },
      data: {
        formation_id,
        nom,
        date_debut: date_debut ? new Date(date_debut) : undefined,
        date_fin: date_fin ? new Date(date_fin) : undefined,
        date_ouverture_inscription: date_ouverture_inscription ? new Date(date_ouverture_inscription) : undefined,
        date_fermeture_inscription: date_fermeture_inscription ? new Date(date_fermeture_inscription) : undefined,
        quota,
        lieu,
        description,
        durée: duree,
        statut,
        siege_id,
        partenaire_id: partenaire_id ?? null,
        delai_validation,
        budget_ht: body.budget_ht !== undefined ? Number(body.budget_ht) : undefined,
        budget_ttc: body.budget_ttc !== undefined ? Number(body.budget_ttc) : undefined,
        nom_formateur: body.nom_formateur !== undefined ? (body.nom_formateur || null) : undefined,
        imputable_taxe: body.imputable_taxe !== undefined ? Boolean(body.imputable_taxe) : undefined,
      },
      include: {
        partenaire: true,
        formation: true,
        siege: true,
        support_documents: {
          select: sessionSupportDocumentMetadataSelect,
          orderBy: { uploaded_at: "desc" },
        },
      }
    });

    return NextResponse.json(session);
  } catch (error) {
    console.error("Error updating session:", error);
    return NextResponse.json(
      { error: "Impossible de mettre à jour la session en raison d'une erreur technique. Veuillez réessayer dans quelques instants." },
      { status: 500 }
    );
  }
}
