import { z } from "zod";
import { cleJour } from "./calendar.js";
import { type Zone, zoneDuMuscle } from "./muscles.js";
import type { TypeRecord } from "./records.js";

/**
 * Le tableau de bord de l'Accueil du web. L'API rend les FAITS de chaque séance depuis
 * une date ; ce module les agrège dans le fuseau de l'appelant — le samedi 21 h à Paris est
 * déjà dimanche en UTC. Tout se dérive à la lecture.
 */

export const PERIODES = ["4s", "3m", "1a"] as const;
export type Periode = (typeof PERIODES)[number];
export const LIBELLE_PERIODE: Record<Periode, string> = {
  "4s": "4 sem.",
  "3m": "3 mois",
  "1a": "1 an",
};

export const requeteTableauDeBord = z.object({ depuis: z.iso.datetime() });

/** Une série qui a battu au moins un record, à ce moment-là. */
export type RecordSeance = {
  slug: string;
  nom: string;
  types: TypeRecord[];
  reps: number | null;
  chargeKg: number | null;
};

export type FaitSeance = {
  id: string;
  nom: string;
  debut: string;
  fin: string;
  seriesFaites: number;
  volumeKg: number;
  /**
   * Un élément par exercice fait : ses muscles du catalogue et ses séries faites hors
   * échauffement (D5), pour la carte de chaleur du web.
   */
  muscles: { principal: string; secondaires: string[]; series: number }[];
  records: RecordSeance[];
};

export type TableauDeBord = {
  /** Depuis `depuis`, la plus récente d'abord. */
  seances: FaitSeance[];
  /** Les séances de toujours : 0 = jamais de séance, état vide. */
  total: number;
  objectifHebdo: number | null;
};

export type Bornes = {
  unite: "semaine" | "mois";
  /** Le premier jour civil de chaque intervalle, du plus ancien à celui en cours. */
  intervalles: string[];
  /** Le premier jour de la période. */
  debut: string;
  /** Le premier jour de la période précédente, de même longueur. */
  precedente: string;
};

const JOUR_MS = 86_400_000;
const enMs = (jour: string) => Date.parse(`${jour}T00:00:00.000Z`);
const enJour = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const moisDecale = (jour: string, n: number) => {
  const d = new Date(enMs(jour));
  return enJour(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
};

/** Les intervalles de la période, découpés dans le fuseau. */
export function bornesPeriode(periode: Periode, maintenant: Date, fuseau: string): Bornes {
  const aujourdhui = cleJour(maintenant.toISOString(), fuseau);
  if (periode === "1a") {
    const mois = `${aujourdhui.slice(0, 7)}-01`;
    const intervalles = Array.from({ length: 12 }, (_, i) => moisDecale(mois, i - 11));
    const debut = intervalles[0] ?? mois;
    return { unite: "mois", intervalles, debut, precedente: moisDecale(debut, -12) };
  }
  const n = periode === "4s" ? 4 : 13;
  // getUTCDay : 0 = dimanche. On veut 0 = lundi.
  const rang = (new Date(enMs(aujourdhui)).getUTCDay() + 6) % 7;
  const lundi = enMs(aujourdhui) - rang * JOUR_MS;
  const intervalles = Array.from({ length: n }, (_, i) =>
    enJour(lundi - (n - 1 - i) * 7 * JOUR_MS),
  );
  const debut = intervalles[0] ?? enJour(lundi);
  return {
    unite: "semaine",
    intervalles,
    debut,
    precedente: enJour(enMs(debut) - n * 7 * JOUR_MS),
  };
}

/**
 * L'instant à demander à l'API : un jour avant la période précédente, à minuit UTC. La marge
 * couvre tout décalage de fuseau ; ce qui la tombe est écarté à l'agrégation.
 */
export const depuisPour = (b: Bornes) => new Date(enMs(b.precedente) - JOUR_MS).toISOString();

const jour = (s: FaitSeance, fuseau: string) => cleJour(s.debut, fuseau);
const dans = (s: FaitSeance, b: Bornes, fuseau: string) => jour(s, fuseau) >= b.debut;
const avant = (s: FaitSeance, b: Bornes, fuseau: string) => {
  const j = jour(s, fuseau);
  return j >= b.precedente && j < b.debut;
};

type Chiffres = { seances: number; volumeKg: number; series: number; records: number };
export type ChiffresCles = { actuelle: Chiffres; precedente: Chiffres | null };

function compter(seances: readonly FaitSeance[]): Chiffres {
  return {
    seances: seances.length,
    volumeKg: Math.round(seances.reduce((v, s) => v + s.volumeKg, 0)),
    series: seances.reduce((n, s) => n + s.seriesFaites, 0),
    records: seances.reduce((n, s) => n + s.records.length, 0),
  };
}

/** La période et la précédente ; sans séance dans la précédente, pas de comparaison. */
export function chiffresCles(
  seances: readonly FaitSeance[],
  b: Bornes,
  fuseau: string,
): ChiffresCles {
  const precedentes = seances.filter((s) => avant(s, b, fuseau));
  return {
    actuelle: compter(seances.filter((s) => dans(s, b, fuseau))),
    precedente: precedentes.length > 0 ? compter(precedentes) : null,
  };
}

/** Les sept jours de la semaine en cours, lundi d'abord, et ses séances. */
export function semaineEnCours(seances: readonly FaitSeance[], maintenant: Date, fuseau: string) {
  const lundi = bornesPeriode("4s", maintenant, fuseau).intervalles.at(-1) ?? "";
  const jours = Array.from({ length: 7 }, () => false);
  let n = 0;
  for (const s of seances) {
    const ecart = Math.round((enMs(jour(s, fuseau)) - enMs(lundi)) / JOUR_MS);
    if (ecart < 0 || ecart > 6) continue;
    jours[ecart] = true;
    n++;
  }
  return { jours, seances: n };
}

/** Séances, volume et durée par intervalle, chacun présent même vide. */
export function tendance(seances: readonly FaitSeance[], b: Bornes, fuseau: string) {
  const points = b.intervalles.map((debut) => ({ debut, seances: 0, volumeKg: 0, dureeSec: 0 }));
  for (const s of seances) {
    const j = jour(s, fuseau);
    if (j < b.debut) continue;
    // Le dernier intervalle commencé au plus tard ce jour-là.
    let i = -1;
    b.intervalles.forEach((d, k) => {
      if (d <= j) i = k;
    });
    const point = points[i];
    if (!point) continue;
    point.seances++;
    point.volumeKg = Math.round(point.volumeKg + s.volumeKg);
    point.dureeSec += Math.max(0, Math.round((Date.parse(s.fin) - Date.parse(s.debut)) / 1000));
  }
  return points;
}

/** Un jour du calendrier et les séances commencées ce jour-là, dans le fuseau. */
export type JourCalendrier = { jour: string; seances: string[] };

/**
 * Le mois (« 2026-10 ») en semaines du lundi, comme un calendrier mural : `null` pour les
 * cases d'avant le 1er et d'après le dernier jour. Chaque jour porte les `id` de ses séances,
 * dans l'ordre reçu.
 */
export function calendrierMois(
  seances: readonly FaitSeance[],
  mois: string,
  fuseau: string,
): (JourCalendrier | null)[][] {
  const premier = `${mois}-01`;
  const nbJours = Math.round((enMs(moisDecale(premier, 1)) - enMs(premier)) / JOUR_MS);
  const decalage = (new Date(enMs(premier)).getUTCDay() + 6) % 7;
  const cases: (JourCalendrier | null)[] = Array.from({ length: decalage }, () => null);
  const parJour = new Map<string, JourCalendrier>();
  for (let i = 0; i < nbJours; i++) {
    const j = { jour: enJour(enMs(premier) + i * JOUR_MS), seances: [] as string[] };
    parJour.set(j.jour, j);
    cases.push(j);
  }
  for (const s of seances) parJour.get(jour(s, fuseau))?.seances.push(s.id);
  while (cases.length % 7) cases.push(null);
  return Array.from({ length: cases.length / 7 }, (_, i) => cases.slice(i * 7, i * 7 + 7));
}

/** Une zone de la silhouette et ses séries de la période ; `niveau` 4 = la plus travaillée. */
export type ChargeZone = { zone: Zone; series: number; niveau: 1 | 2 | 3 | 4 };

/**
 * La carte de chaleur des muscles, comme Hevy : une série compte 1 pour la zone du muscle
 * principal, ½ pour chaque zone secondaire — une zone ne compte qu'une fois par exercice, au plus
 * fort de ses rôles. Les niveaux se rapportent à la zone la plus travaillée, pour que la carte
 * reste lisible sur 4 semaines comme sur un an. La plus travaillée d'abord.
 */
export function chargeMuscles(
  seances: readonly FaitSeance[],
  b: Bornes,
  fuseau: string,
): ChargeZone[] {
  const total = new Map<Zone, number>();
  for (const s of seances.filter((x) => dans(x, b, fuseau))) {
    for (const e of s.muscles) {
      const poids = new Map<Zone, number>();
      for (const m of e.secondaires) {
        const z = zoneDuMuscle(m);
        if (z) poids.set(z, 0.5);
      }
      const p = zoneDuMuscle(e.principal);
      if (p) poids.set(p, 1);
      for (const [z, w] of poids) total.set(z, (total.get(z) ?? 0) + w * e.series);
    }
  }
  const max = Math.max(...total.values());
  return [...total]
    .sort((x, y) => y[1] - x[1])
    .map(([zone, series]) => ({
      zone,
      series,
      niveau: Math.min(4, Math.max(1, Math.ceil((series / max) * 4))) as ChargeZone["niveau"],
    }));
}

/** Les `n` derniers records battus sur la période, la séance la plus récente d'abord. */
export function recordsRecents(
  seances: readonly FaitSeance[],
  b: Bornes,
  fuseau: string,
  n: number,
) {
  return seances
    .filter((s) => dans(s, b, fuseau))
    .flatMap((s) => s.records.map((r) => ({ ...r, date: s.debut, seanceId: s.id })))
    .slice(0, n);
}
