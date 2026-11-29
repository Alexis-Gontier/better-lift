import { normaliserRecherche, type RoutineResume } from "@better-lift/shared";
import { queryOptions } from "@tanstack/react-query";
import { api, lire } from "./api";

/**
 * Les routines et leurs dossiers, lus par la page Routines et par la recherche. LE PIÈGE DES
 * CLÉS : lectures et écritures partagent la racine `["routines"]`, et chaque écriture l'invalide
 * EN ENTIER — liste, dossiers, détails. Une clé plus étroite laisserait l'écran sur l'ancienne
 * version après un enregistrement réussi.
 */
export const routinesKeys = {
  all: ["routines"] as const,
  liste: () => ["routines", "liste"] as const,
  detail: (id: string) => ["routines", "detail", id] as const,
  seances: (id: string) => ["routines", "seances", id] as const,
  precedentes: (slugs: readonly string[]) => ["routines", "precedentes", [...slugs]] as const,
};

export type ListeRoutines = { routines: RoutineResume[]; dossiers: { id: string; nom: string }[] };

export const routinesQuery = () =>
  queryOptions({
    queryKey: routinesKeys.liste(),
    queryFn: async (): Promise<ListeRoutines> => {
      const res = await lire(() => api.routines.$get(), "Les routines n'ont pas pu être chargées.");
      return res.json();
    },
  });

/** Sans casse ni accents, sur le nom de la routine et ceux de ses exercices. */
export function routineCorrespond(routine: RoutineResume, saisie: string): boolean {
  const q = normaliserRecherche(saisie);
  if (!q) return true;
  return [routine.nom, ...routine.exercices.map((e) => e.nom)].some((n) =>
    normaliserRecherche(n).includes(q),
  );
}
