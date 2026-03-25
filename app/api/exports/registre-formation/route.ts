import { getServerSession } from "next-auth/next";
import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import path from "path";

import { authOptions } from "@/lib/authOptions";
import prisma from "@/lib/prisma";

const SHEET_NAME = "Registre Lilia";
const DATA_START_ROW = 4;
const LAST_COLUMN_INDEX = 32;
const MIN_YEAR = 2000;
const MAX_YEAR = 2100;
const FRENCH_MONTHS = [
  "Janvier",
  "Fevrier",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Aout",
  "Septembre",
  "Octobre",
  "Novembre",
  "Decembre",
];

function isValidYear(year: number) {
  return Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR;
}

function cloneCellStyle(source: ExcelJS.Cell, target: ExcelJS.Cell) {
  target.style = JSON.parse(JSON.stringify(source.style ?? {}));
}

function cloneRowStyle(
  worksheet: ExcelJS.Worksheet,
  sourceRowNumber: number,
  targetRowNumber: number
) {
  const sourceRow = worksheet.getRow(sourceRowNumber);
  const targetRow = worksheet.getRow(targetRowNumber);

  targetRow.height = sourceRow.height;

  for (let columnIndex = 1; columnIndex <= LAST_COLUMN_INDEX; columnIndex += 1) {
    cloneCellStyle(sourceRow.getCell(columnIndex), targetRow.getCell(columnIndex));
  }
}

function buildMonthLabelFromDates(dates: Date[]) {
  if (dates.length === 0) {
    return "";
  }

  const sortedDates = [...dates].sort((left, right) => left.getTime() - right.getTime());
  const monthLabels: string[] = [];

  for (const date of sortedDates) {
    const label = FRENCH_MONTHS[date.getMonth()] ?? "";
    if (label && monthLabels[monthLabels.length - 1] !== label) {
      monthLabels.push(label);
    }
  }

  return monthLabels.join("/");
}

function buildMonthLabelFromInterval(start: Date, end: Date) {
  const normalizedStart = new Date(start.getFullYear(), start.getMonth(), 1);
  const normalizedEnd = new Date(end.getFullYear(), end.getMonth(), 1);
  const dates: Date[] = [];

  for (
    let cursor = normalizedStart;
    cursor.getTime() <= normalizedEnd.getTime();
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
  ) {
    dates.push(new Date(cursor));
  }

  return buildMonthLabelFromDates(dates);
}

function computeCurrentAge(dateOfBirth: Date | null) {
  if (!dateOfBirth) {
    return "";
  }

  const today = new Date();
  let age = today.getFullYear() - dateOfBirth.getFullYear();
  const hasBirthdayPassed =
    today.getMonth() > dateOfBirth.getMonth() ||
    (today.getMonth() === dateOfBirth.getMonth() && today.getDate() >= dateOfBirth.getDate());

  if (!hasBirthdayPassed) {
    age -= 1;
  }

  return age >= 0 ? age : "";
}

function uniqueDayCount(dates: Date[]) {
  const uniqueDays = new Set(
    dates.map((date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`)
  );

  return uniqueDays.size;
}

function buildManagerLabel(manager: { prenom: string; nom: string } | null) {
  if (!manager) {
    return "";
  }

  return `${manager.prenom} ${manager.nom}`.trim();
}

function resolveManagerAtDate(
  managerHistory: Array<{
    date_debut: Date;
    date_fin: Date | null;
    manager: { prenom: string; nom: string } | null;
  }>,
  referenceDate: Date | null,
  fallbackManager: { prenom: string; nom: string } | null
) {
  if (managerHistory.length === 0) {
    return fallbackManager;
  }

  if (!referenceDate) {
    return fallbackManager;
  }

  const referenceTime = referenceDate.getTime();
  const matchingEntry = [...managerHistory]
    .sort((left, right) => right.date_debut.getTime() - left.date_debut.getTime())
    .find((entry) => {
      const startTime = entry.date_debut.getTime();
      const endTime = entry.date_fin?.getTime();

      return startTime <= referenceTime && (endTime === undefined || endTime === null || referenceTime < endTime);
    });

  return matchingEntry?.manager ?? null;
}

function toExcelDate(value: Date | null) {
  return value ?? "";
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }

  if (session.user.droits_id !== 1) {
    return NextResponse.json({ error: "Acces reserve aux administrateurs" }, { status: 403 });
  }

  const yearParam = request.nextUrl.searchParams.get("year");
  const year = Number(yearParam);

  if (!isValidYear(year)) {
    return NextResponse.json({ error: "Annee invalide" }, { status: 400 });
  }

  const startOfYear = new Date(year, 0, 1);
  const startOfNextYear = new Date(year + 1, 0, 1);

  try {
    const workbook = new ExcelJS.Workbook();
    const templatePath = path.join(process.cwd(), "templates", "registre-formation-template.xlsx");

    await workbook.xlsx.readFile(templatePath);

    const worksheet = workbook.getWorksheet(SHEET_NAME);
    if (!worksheet) {
      return NextResponse.json({ error: "Template introuvable" }, { status: 500 });
    }

    worksheet.getCell("A1").value = `TABLEAU RECAPITULATIF DES RENSEIGNEMENTS DES PARTICIPANTS AUX FORMATIONS ANNEE ${year}`;

    const formationAssignments = await prisma.formationAssignee.findMany({
      where: {
        session_id: { not: null },
        session: {
          is: {
            date_debut: { lt: startOfNextYear },
            date_fin: { gte: startOfYear },
          },
        },
      },
      orderBy: [
        { session: { date_debut: "asc" } },
        { utilisateur: { nom: "asc" } },
        { utilisateur: { prenom: "asc" } },
      ],
      select: {
        id: true,
        statut: true,
        date_debut: true,
        date_fin: true,
        utilisateur_id: true,
        session_id: true,
        formation: {
          select: {
            nom: true,
            type: true,
          },
        },
        utilisateur: {
          select: {
            matricule: true,
            nom: true,
            prenom: true,
            sexe: true,
            date_naissance: true,
            manager: {
              select: {
                nom: true,
                prenom: true,
              },
            },
            manager_history: {
              select: {
                date_debut: true,
                date_fin: true,
                manager: {
                  select: {
                    nom: true,
                    prenom: true,
                  },
                },
              },
            },
            categorie: {
              select: {
                nom: true,
              },
            },
          },
        },
        mobilite: {
          select: {
            poste: {
              select: {
                nom: true,
              },
            },
          },
        },
        session: {
          select: {
            id: true,
            date_debut: true,
            date_fin: true,
            lieu: true,
            budget_ht: true,
            budget_ttc: true,
            nom_formateur: true,
            imputable_taxe: true,
            partenaire: {
              select: {
                nom: true,
              },
            },
            siege: {
              select: {
                nom: true,
              },
            },
            seances: {
              orderBy: {
                date: "asc",
              },
              select: {
                id: true,
                date: true,
                duree_heures: true,
              },
            },
          },
        },
      },
    });

    const sessionIds = [...new Set(formationAssignments.map((item) => item.session_id).filter(Boolean))] as number[];
    const utilisateurIds = [...new Set(formationAssignments.map((item) => item.utilisateur_id))];

    const inscriptions = sessionIds.length
      ? await prisma.sessionInscription.findMany({
          where: {
            session_id: { in: sessionIds },
            utilisateur_id: { in: utilisateurIds },
            validee: true,
            convertie_en_formation: true,
          },
          orderBy: {
            id: "desc",
          },
          select: {
            id: true,
            session_id: true,
            utilisateur_id: true,
            services: {
              select: {
                hebergement_montant: true,
                transport_montant: true,
                restauration_montant: true,
              },
            },
            presences: {
              select: {
                present: true,
                seance: {
                  select: {
                    date: true,
                    duree_heures: true,
                  },
                },
              },
            },
          },
        })
      : [];

    const inscriptionsByKey = new Map<string, (typeof inscriptions)[number]>();
    for (const inscription of inscriptions) {
      const key = `${inscription.session_id}:${inscription.utilisateur_id}`;
      if (!inscriptionsByKey.has(key)) {
        inscriptionsByKey.set(key, inscription);
      }
    }

    const initialRowCount = worksheet.rowCount;
    let rowNumber = DATA_START_ROW;

    for (const assignment of formationAssignments) {
      if (!assignment.session || !assignment.session_id) {
        continue;
      }

      if (rowNumber > initialRowCount) {
        cloneRowStyle(worksheet, DATA_START_ROW, rowNumber);
      }

      const inscription = inscriptionsByKey.get(`${assignment.session_id}:${assignment.utilisateur_id}`);
      const attendedSeances = (inscription?.presences ?? [])
        .filter((presence) => presence.present)
        .map((presence) => ({
          date: new Date(presence.seance.date),
          duree: presence.seance.duree_heures,
        }))
        .sort((left, right) => left.date.getTime() - right.date.getTime());

      const hasNoSessionSeances = assignment.session.seances.length === 0;

      const dateDebut = assignment.date_debut;
      const dateFin = assignment.date_fin;
      const mois = attendedSeances.length
        ? buildMonthLabelFromDates(attendedSeances.map((item) => item.date))
        : hasNoSessionSeances
          ? buildMonthLabelFromInterval(assignment.session.date_debut, assignment.session.date_fin)
          : "";
      const managerAtFormation = resolveManagerAtDate(
        assignment.utilisateur.manager_history,
        assignment.date_debut ?? assignment.session.date_debut,
        assignment.utilisateur.manager
      );
      const volumeHoraire = attendedSeances.reduce((total, item) => total + item.duree, 0);
      const nombreJours = uniqueDayCount(attendedSeances.map((item) => item.date));
      const currentRow = worksheet.getRow(rowNumber);

      currentRow.getCell(1).value = assignment.utilisateur.matricule;
      currentRow.getCell(2).value = assignment.utilisateur.nom;
      currentRow.getCell(3).value = assignment.utilisateur.prenom;
      currentRow.getCell(4).value = "";
      currentRow.getCell(5).value = assignment.formation.nom;
      currentRow.getCell(6).value = assignment.session.partenaire?.nom ?? "";
      currentRow.getCell(7).value = assignment.session.nom_formateur ?? "";
      currentRow.getCell(8).value = toExcelDate(dateDebut);
      currentRow.getCell(8).numFmt = "dd/mm/yyyy";
      currentRow.getCell(9).value = toExcelDate(dateFin);
      currentRow.getCell(9).numFmt = "dd/mm/yyyy";
      currentRow.getCell(10).value = mois;
      currentRow.getCell(11).value = assignment.session.lieu?.trim() || assignment.session.siege?.nom || "";
      currentRow.getCell(12).value = nombreJours;
      currentRow.getCell(13).value = volumeHoraire;
      currentRow.getCell(14).value = assignment.utilisateur.categorie?.nom ?? "";
      currentRow.getCell(15).value = assignment.utilisateur.sexe ?? "";
      currentRow.getCell(16).value = computeCurrentAge(assignment.utilisateur.date_naissance);
      currentRow.getCell(17).value = assignment.mobilite.poste.nom;
      currentRow.getCell(18).value = assignment.session.siege?.nom ?? "";
      currentRow.getCell(19).value = buildManagerLabel(managerAtFormation);
      currentRow.getCell(20).value = "";
      currentRow.getCell(21).value = "";
      currentRow.getCell(22).value = assignment.formation.type === "externe" ? "Externe" : "Interne";
      currentRow.getCell(23).value = assignment.session.imputable_taxe ? "Oui" : "Non";
      currentRow.getCell(24).value = assignment.statut;
      currentRow.getCell(25).value = "";
      currentRow.getCell(26).value = assignment.session.budget_ht ?? 0;
      currentRow.getCell(27).value = assignment.session.budget_ttc ?? 0;
      currentRow.getCell(28).value = inscription?.services?.restauration_montant ?? 0;
      currentRow.getCell(29).value = inscription?.services?.hebergement_montant ?? 0;
      currentRow.getCell(30).value = inscription?.services?.transport_montant ?? 0;
      currentRow.getCell(31).value = "";
      currentRow.getCell(32).value = "";

      rowNumber += 1;
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const uint8 = new Uint8Array(buffer as ArrayBuffer);
    const filename = `registre-formation-${year}.xlsx`;

    return new NextResponse(uint8, {
      headers: {
        "Content-Disposition": `attachment; filename=\"${filename}\"`,
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Length": uint8.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error("[export][registre-formation] Echec de generation:", error);
    return NextResponse.json(
      {
        error: "Impossible de generer l'export du registre de formation",
        detail: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
