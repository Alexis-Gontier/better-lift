import { groupeDe } from "@better-lift/shared";

/**
 * Le canal entre un écran et la modale « Réorganiser », comme celui du choix d'exercices :
 * la modale est un écran à part, elle ne lit ni la séance ni le brouillon. L'appelant dépose
 * la liste et la façon de déplacer ; chaque dépôt s'applique chez lui, aussitôt.
 */
export type ElementReorganise = {
  /** Stable pendant le glisser, même quand le même mouvement revient deux fois. */
  cle: string;
  nom: string;
  /** La lettre de son superset, `null` hors groupe. */
  lettre: string | null;
  nbSeries: number;
};

type Reorganisation = {
  elements: ElementReorganise[];
  /** Applique le déplacement chez l'appelant et rend la liste à jour (lettres recalculées). */
  deplacer: (de: number, vers: number) => ElementReorganise[];
};

let enCours: Reorganisation | null = null;

export function ouvrirReorganisation(
  elements: ElementReorganise[],
  deplacer: Reorganisation["deplacer"],
) {
  enCours = { elements, deplacer };
}

export function lireReorganisation(): Reorganisation | null {
  return enCours;
}

/** La liste à montrer, depuis des exercices (séance ou brouillon) et leurs clés. */
export function versElements(
  exercices: readonly {
    nom: string;
    series: readonly unknown[];
    supersetGroupe?: number | null;
  }[],
  cles: readonly string[],
): ElementReorganise[] {
  return exercices.map((e, i) => ({
    cle: cles[i] ?? String(i),
    nom: e.nom,
    lettre: groupeDe(exercices, i)?.lettre ?? null,
    nbSeries: e.series.length,
  }));
}
