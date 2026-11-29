import { normaliserRecherche, type SeanceFil } from "@better-lift/shared";
import { infiniteQueryOptions } from "@tanstack/react-query";
import { api, lire } from "./api";

/**
 * Les séances, lues par l'historique et par la recherche. `["seances"]` est leur racine.
 * Supprimer une séance touche aussi ce qui en dérive : les routines (dernière séance, stats) et
 * les exercices (faits, historiques).
 */
export const seancesKeys = {
  liste: () => ["seances", "liste"] as const,
  detail: (id: string) => ["seances", "detail", id] as const,
};

export type PageSeances = { seances: SeanceFil[]; total: number; page: number; taille: number };

export const seancesQuery = () =>
  infiniteQueryOptions({
    queryKey: seancesKeys.liste(),
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<PageSeances> => {
      const res = await lire(
        () => api.seances.$get({ query: { page: String(pageParam), taille: "30" } }),
        "L'historique n'a pas pu être chargé.",
      );
      return res.json();
    },
    getNextPageParam: (p) => (p.page * p.taille < p.total ? p.page + 1 : undefined),
  });

/** Sans casse ni accents, sur le nom de la séance et ses premiers exercices. */
export function seanceCorrespond(s: SeanceFil, saisie: string): boolean {
  const q = normaliserRecherche(saisie);
  if (!q) return true;
  return [s.nom, ...s.apercu.map((e) => e.nom)].some((n) => normaliserRecherche(n).includes(q));
}
