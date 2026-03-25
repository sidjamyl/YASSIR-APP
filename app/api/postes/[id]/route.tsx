import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { z } from "zod";
import validator from "validator";

// --- Schémas de validation Zod ---
const posteUpdateSchema = z.object({
  nom: z
    .string()
    .min(1, "Le nom est requis")
    .max(200, "Le nom doit faire moins de 200 caractères")
    .optional(),
  
  description: z
    .string()
    .max(5000, "La description doit faire moins de 5000 caractères")
    .optional(),
});


export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant du poste est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    const poste = await prisma.poste.findUnique({
      where: { id },
    });

    if (!poste) {
      return NextResponse.json({ error: "Le poste demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }

    return NextResponse.json(poste);
  } catch (error) {
    console.error("Erreur lors de la récupération du poste:", error);
    return NextResponse.json({ error: "Impossible de récupérer le poste en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/postes/{id}:
 *   patch:
 *     description: Modifie un poste existant
 *     tags:
 *       - Postes
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du poste à modifier
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nom:
 *                 type: string
 *                 example: "Développeur Frontend Senior"
 *               description:
 *                 type: string
 *                 example: "Développeur expérimenté spécialisé dans les technologies frontend"
 *     responses:
 *       200:
 *         description: Poste modifié avec succès
 *       400:
 *         description: ID invalide ou données invalides
 *       404:
 *         description: Poste non trouvé
 *       500:
 *         description: Erreur serveur
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    
    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant du poste est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
    }
    
    const id = parseInt(idStr);

    const body = await request.json();
    
    // Validation Zod
    const parsed = posteUpdateSchema.safeParse(body);
    if (!parsed.success) {
      console.error("[API][postes][PATCH] Validation échouée:", parsed.error.flatten());
      return NextResponse.json(
        { error: "Les données saisies ne sont pas valides. Vérifiez les champs du formulaire.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { nom, description } = parsed.data;
    
    // Vérifier que le poste existe
    const existingPoste = await prisma.poste.findUnique({
      where: { id }
    });

    if (!existingPoste) {
      return NextResponse.json({ error: "Le poste demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }
    
    // Mise à jour du poste
    const poste = await prisma.poste.update({
      where: { id },
      data: {
        nom,
        description,
      }
    });
    
    return NextResponse.json(poste);
  } catch (error) {
    console.error("Erreur lors de la mise à jour du poste:", error);
    return NextResponse.json({ error: "Impossible de modifier le poste en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}

/**
 * @swagger
 * /api/postes/{id}:
 *   delete:
 *     description: Supprime un poste
 *     tags:
 *       - Postes
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID du poste à supprimer
 *     responses:
 *       204:
 *         description: Poste supprimé avec succès
 *       400:
 *         description: ID invalide
 *       404:
 *         description: Poste non trouvé
 *       500:
 *         description: Erreur serveur
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;

    if (!validator.isInt(idStr, { min: 1 })) {
      return NextResponse.json({ error: "L'identifiant du poste est invalide. Vérifiez l'URL ou actualisez la page." }, { status: 400 });
    }

    const id = parseInt(idStr);

    const poste = await prisma.poste.findUnique({
      where: { id },
      include: {
        mobilites: {
          select: { id: true, date_fin: true },
        },
      },
    });

    if (!poste) {
      return NextResponse.json({ error: "Le poste demandé n'existe pas ou a été supprimé. Veuillez actualiser la liste." }, { status: 404 });
    }

    // Bloquer la suppression si des mobilités sont liées
    if (poste.mobilites && poste.mobilites.length > 0) {
      const activeCount = poste.mobilites.filter(m => m.date_fin === null).length;
      const historicalCount = poste.mobilites.filter(m => m.date_fin !== null).length;

      return NextResponse.json(
        {
          error: "Impossible de supprimer ce poste car des mobilités y sont rattachées. Veuillez d'abord réaffecter ou clôturer les mobilités concernées.",
          activeCount,
          historicalCount,
          totalMobilites: poste.mobilites.length,
        },
        { status: 409 }
      );
    }

    // Aucune mobilité : suppression sûre
    await prisma.$transaction(async (tx) => {
      await tx.formationPoste.deleteMany({
        where: { poste_id: id },
      });

      await tx.poste.delete({
        where: { id },
      });
    });

    return NextResponse.json({ message: "Poste supprimé avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression du poste:", error);
    return NextResponse.json({ error: "Impossible de supprimer le poste en raison d'une erreur technique. Veuillez réessayer ou contacter l'administrateur." }, { status: 500 });
  }
}