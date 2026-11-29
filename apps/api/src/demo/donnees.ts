import { cleJour, decalerDeJours } from "@better-lift/shared";

/**
 * Les données du compte de démonstration, en calcul pur : `remplir.ts` les écrit.
 *
 * Les séances sont datées par rapport au jour où le script tourne, pour que la
 * démo ait toujours l'air récente ; les jours se découpent à Paris, jamais en UTC.
 */

export const FUSEAU_DEMO = "Europe/Paris";

type TypeSerieDemo = "ECHAUFFEMENT" | "NORMALE";

type ExerciceModele = {
  slug: string;
  reposSec: number;
  /** Charge de départ, en kilos ; `null` au poids du corps. */
  depart: number | null;
  /** Ce qu'on ajoute toutes les deux semaines. */
  pas: number;
  series: number;
  reps: number;
  echauffement?: boolean;
};

type RoutineModele = { nom: string; dossier: string | null; exercices: ExerciceModele[] };

export const DOSSIER_DEMO = "Push Pull Legs";

export const ROUTINES_DEMO: RoutineModele[] = [
  {
    nom: "Push",
    dossier: DOSSIER_DEMO,
    exercices: [
      {
        slug: "barbell-bench-press",
        reposSec: 150,
        depart: 75,
        pas: 2.5,
        series: 4,
        reps: 8,
        echauffement: true,
      },
      {
        slug: "dumbbell-incline-bench-press",
        reposSec: 120,
        depart: 24,
        pas: 2,
        series: 3,
        reps: 10,
      },
      { slug: "dumbbell-lateral-raise", reposSec: 60, depart: 8, pas: 1, series: 3, reps: 15 },
      { slug: "cable-pushdown", reposSec: 60, depart: 25, pas: 2.5, series: 3, reps: 12 },
    ],
  },
  {
    nom: "Pull",
    dossier: DOSSIER_DEMO,
    exercices: [
      {
        slug: "barbell-bent-over-row",
        reposSec: 150,
        depart: 60,
        pas: 2.5,
        series: 4,
        reps: 8,
        echauffement: true,
      },
      { slug: "pull-up", reposSec: 120, depart: null, pas: 0, series: 3, reps: 8 },
      { slug: "cable-seated-row", reposSec: 90, depart: 50, pas: 2.5, series: 3, reps: 10 },
      { slug: "barbell-curl", reposSec: 60, depart: 25, pas: 2.5, series: 3, reps: 10 },
    ],
  },
  {
    nom: "Jambes",
    dossier: DOSSIER_DEMO,
    exercices: [
      {
        slug: "barbell-full-squat",
        reposSec: 180,
        depart: 90,
        pas: 2.5,
        series: 4,
        reps: 6,
        echauffement: true,
      },
      {
        slug: "barbell-romanian-deadlift",
        reposSec: 120,
        depart: 70,
        pas: 2.5,
        series: 3,
        reps: 8,
      },
      { slug: "lever-leg-extension", reposSec: 60, depart: 40, pas: 2.5, series: 3, reps: 12 },
      { slug: "lever-lying-leg-curl", reposSec: 60, depart: 35, pas: 2.5, series: 3, reps: 12 },
    ],
  },
  {
    nom: "Épaules express",
    dossier: null,
    exercices: [
      {
        slug: "barbell-seated-overhead-press",
        reposSec: 120,
        depart: 40,
        pas: 2.5,
        series: 3,
        reps: 8,
      },
      { slug: "dumbbell-lateral-raise", reposSec: 60, depart: 8, pas: 1, series: 3, reps: 15 },
    ],
  },
];

/** Tous les slugs utilisés, pour vérifier le catalogue avant d'écrire. */
export const SLUGS_DEMO = [
  ...new Set(ROUTINES_DEMO.flatMap((r) => r.exercices.map((e) => e.slug))),
];

export type SerieDemo = { type: TypeSerieDemo; reps: number; chargeKg: number | null };
export type ExerciceDemo = { slug: string; reposSec: number; series: SerieDemo[] };
export type SeanceDemo = { routine: string; debut: string; fin: string; exercices: ExerciceDemo[] };

const SEMAINES = 6;
const PAR_SEMAINE = 3;
const HEURE = 18;
const DUREE_MIN = 65;

/** L'instant où il est `heure` h pile, à Paris, le jour civil de `iso`. */
function aHeure(iso: string, heure: number): string {
  const [a = 0, m = 1, j = 1] = cleJour(iso, FUSEAU_DEMO).split("-").map(Number);
  // On part de l'heure voulue en UTC, puis on corrige de l'écart lu par `Intl`.
  const essai = Date.UTC(a, m - 1, j, heure);
  const lue = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: FUSEAU_DEMO,
    }).format(essai),
  );
  return new Date(essai - (lue - heure) * 3_600_000).toISOString();
}

function series(e: ExerciceModele, bloc: number, premiereDuBloc: boolean): SerieDemo[] {
  const charge = e.depart === null ? null : e.depart + e.pas * bloc;
  const out: SerieDemo[] = [];
  if (e.echauffement && charge !== null) {
    out.push({ type: "ECHAUFFEMENT", reps: 10, chargeKg: Math.round(charge / 2 / 2.5) * 2.5 });
  }
  for (let s = 0; s < e.series; s++) {
    // La première séance d'une nouvelle charge, la dernière série lâche une rep.
    const derniere = s === e.series - 1;
    out.push({
      type: "NORMALE",
      reps: derniere && premiereDuBloc ? e.reps - 1 : e.reps,
      chargeKg: charge,
    });
  }
  return out;
}

/**
 * Six semaines de Push, Pull, Jambes, de la plus ancienne à la plus récente ; la
 * dernière la veille de `aujourdhui`. La charge monte toutes les deux semaines.
 */
export function seancesDemo(aujourdhui: Date): SeanceDemo[] {
  const cycle = ROUTINES_DEMO.filter((r) => r.dossier === DOSSIER_DEMO);
  const total = SEMAINES * PAR_SEMAINE;
  const hier = decalerDeJours(aujourdhui.toISOString(), -1, FUSEAU_DEMO);
  const out: SeanceDemo[] = [];
  for (let i = 0; i < total; i++) {
    // i = 0 la plus ancienne. Un jour sur deux, un jour de plus en fin de semaine.
    const depuisLaFin = total - 1 - i;
    const recul = 2 * depuisLaFin + Math.floor(depuisLaFin / PAR_SEMAINE);
    const debut = aHeure(decalerDeJours(hier, -recul, FUSEAU_DEMO), HEURE);
    const semaine = Math.floor(i / PAR_SEMAINE);
    const bloc = Math.floor(semaine / 2);
    const routine = cycle[i % cycle.length] as RoutineModele;
    out.push({
      routine: routine.nom,
      debut,
      fin: new Date(Date.parse(debut) + DUREE_MIN * 60_000).toISOString(),
      exercices: routine.exercices.map((e) => ({
        slug: e.slug,
        reposSec: e.reposSec,
        series: series(e, bloc, semaine % 2 === 0),
      })),
    });
  }
  return out;
}
