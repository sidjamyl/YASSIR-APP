import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const formationAssigneeCreateSchema = z.object({
  utilisateur_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID utilisateur doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  formation_id: z
    .union([z.string(), z.number()])
    .refine((val) => {
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID formation doit être un entier positif",
    })
    .transform((val) => typeof val === 'number' ? val : parseInt(val, 10)),
  
  mobilite_id: z
    .union([z.string(), z.number()])
    .optional()
    .refine((val) => {
      if (val === undefined) return true;
      const strVal = val.toString();
      return validator.isInt(strVal, { min: 1 });
    }, {
      message: "L'ID mobilité doit être un entier positif",
    })
    .transform((val) => val === undefined ? undefined : (typeof val === 'number' ? val : parseInt(val, 10))),
  
  date_assignation: z
    .string()
    .optional()
    .refine((val) => !val || validator.isISO8601(val), {
      message: "Format de date d'assignation invalide (ISO 8601 requis)",
    })
    .transform((val) => val ? new Date(val) : new Date()),
});


export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation Zod
    const parsed = formationAssigneeCreateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][formations-assignees][POST] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { utilisateur_id, formation_id, mobilite_id, date_assignation } = parsed.data;

    // Verify utilisateur exists
    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id: utilisateur_id },
    });
    if (!utilisateur) {
      return NextResponse.json({ error: "L'utilisateur sélectionné n'existe pas ou a été supprimé. Veuillez en choisir un autre." }, { status: 404 });
    }

    // Verify formation exists and get its details
    const formation = await prisma.formation.findUnique({
      where: { id: formation_id },
    });
    if (!formation) {
      return NextResponse.json({ error: "La formation sélectionnée n'existe pas ou a été supprimée. Veuillez en choisir une autre." }, { status: 404 });
    }

    // Check if formation is already assigned to this user
    const existingAssignment = await prisma.formationAssignee.findFirst({
      where: {
        utilisateur_id,
        formation_id,
      },
    });

    if (existingAssignment) {
      return NextResponse.json(
        { error: "Cette formation est déjà assignée à cet utilisateur.", existingAssignment },
        { status: 409 }
      );
    }

    // Handle mobilité - use specified mobilité or get most recent if not specified
    let selectedMobiliteId = mobilite_id;
    let selectedMobilite;
    
    if (!selectedMobiliteId) {
      // Get user's most recent mobilité
      selectedMobilite = await prisma.mobilite.findFirst({
        where: {
          utilisateur_id,
        },
        include: {
          poste: true,
        },
        orderBy: {
          date_debut: 'desc',
        },
      });

      if (!selectedMobilite) {
        return NextResponse.json(
          { error: "Aucune mobilité n'a été trouvée pour cet utilisateur. Veuillez d'abord lui attribuer un poste via une mobilité." },
          { status: 404 }
        );
      }

      selectedMobiliteId = selectedMobilite.id;
    } else {
      // Verify specified mobilité exists and belongs to the user
      selectedMobilite = await prisma.mobilite.findUnique({
        where: { 
          id: selectedMobiliteId,
          utilisateur_id, // Ensure mobilité belongs to the specified user
        },
        include: {
          poste: true,
        },
      });
      
      if (!selectedMobilite) {
        return NextResponse.json(
          { error: "La mobilité spécifiée n'existe pas ou n'appartient pas à cet utilisateur. Veuillez vérifier votre sélection." },
          { status: 404 }
        );
      }
    }

    // Check if formation is compatible with the user's position (if not generic)
    if (!formation.generique) {
      // Fetch formation-poste relationships to verify compatibility
      const formationPostes = await prisma.formationPoste.findMany({
        where: {
          formation_id: formation.id,
        },
      });
      
      const compatiblePostes = formationPostes.map(fp => fp.poste_id);
      
      // If the formation is linked to specific posts but the user's current post is not among them
      if (compatiblePostes.length > 0 && !compatiblePostes.includes(selectedMobilite.poste_id)) {
        return NextResponse.json(
          { 
            error: "Cette formation est spécifique à d'autres postes que celui de l'utilisateur. Elle ne peut pas lui être assignée.",
            formation_postes: compatiblePostes,
            user_poste: selectedMobilite.poste_id
          },
          { status: 409 }
        );
      }
    }

    // Create the formation assignment
    const formationAssignee = await prisma.formationAssignee.create({
      data: {
        utilisateur_id,
        formation_id,
        mobilite_id: selectedMobiliteId,
        date_assignation,
        statut: "non_faite",  // Default status
        competence_acquise: "en_attente",
        valide_par_manager: "en_attente",
      },
    });

    return NextResponse.json(formationAssignee, { status: 201 });
  } catch (error) {
    console.error("Error assigning formation:", error);
    return NextResponse.json({ error: "Impossible d'assigner la formation en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}


export async function GET(request: NextRequest) {
  try {
    // Get query parameters
    const url = new URL(request.url);
    const statut = url.searchParams.get('statut') as string | null;
    const pendingValidation = url.searchParams.get('pending_validation') === 'true';

    // Build where clause with filters
    const whereClause: any = {};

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
    
    // If pending_validation is true, add additional filters
    if (pendingValidation) {
      whereClause.statut = "completee"; // Must be completed
      whereClause.competence_acquise = "en_attente"; // Not yet validated for competence
      whereClause.valide_par_manager = "en_attente"; // Not yet validated by manager
    }

    // Get formations assignées with related data
    const formationsAssignees = await prisma.formationAssignee.findMany({
      where: whereClause,
      include: {
        formation: true,
        utilisateur: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
            matricule: true,
            photo_url: true,
            manager_id: true,
          },
        },
        mobilite: {
          include: {
            poste: true,
          },
        },
        session: {
          select: {
            id: true,
            nom: true,
            delai_validation: true,
            seances: {
              select: { id: true },
            },
          },
        },
      },
      orderBy: {
        date_fin: 'desc',
      },
    });

    // For pending validations, enrich with presence data
    if (pendingValidation) {
      const enriched = await Promise.all(
        formationsAssignees.map(async (fa: any) => {
          if (fa.session_id) {
            const inscription = await prisma.sessionInscription.findFirst({
              where: {
                session_id: fa.session_id,
                utilisateur_id: fa.utilisateur_id,
                validee: true,
              },
              include: {
                presences: {
                  select: { present: true, seance_id: true },
                },
              },
            });
            return {
              ...fa,
              _presences: inscription?.presences || [],
              _totalSeances: fa.session?.seances?.length || 0,
            };
          }
          return { ...fa, _presences: [], _totalSeances: 0 };
        })
      );
      return NextResponse.json(enriched);
    }

    return NextResponse.json(formationsAssignees);
  } catch (error) {
    console.error("[API][formations-assignees][GET] Error fetching formations assignées:", error);
    return NextResponse.json({ error: "Impossible de récupérer la liste des formations assignées en raison d'une erreur technique. Veuillez réessayer dans quelques instants." }, { status: 500 });
  }
}
