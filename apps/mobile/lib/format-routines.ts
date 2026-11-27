import type { RoutineResume } from "@better-lift/shared";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

/**
 * L'affichage de l'onglet Routines, comme la bibliothèque de Spotify : le tri
 * à gauche, le format (liste ou grille de trois) à droite. Gardé sur le
 * téléphone : c'est un réglage d'appareil.
 */
export type FormatRoutines = "liste" | "grille";
export type TriRoutines = "recentes" | "alphabetique" | "perso";

export const LIBELLES_TRI: Record<TriRoutines, string> = {
  recentes: "Récentes",
  alphabetique: "Ordre alphabétique",
  perso: "Ton ordre",
};

type Affichage = { format: FormatRoutines; tri: TriRoutines };

const CLE = "better-lift:affichage-routines";
const DEFAUT: Affichage = { format: "liste", tri: "recentes" };

const lu = (brut: string | null): Affichage => {
  try {
    const v = brut ? (JSON.parse(brut) as Partial<Affichage>) : {};
    return {
      format: v.format === "grille" ? "grille" : "liste",
      tri: v.tri && v.tri in LIBELLES_TRI ? v.tri : DEFAUT.tri,
    };
  } catch {
    return DEFAUT;
  }
};

export function useAffichageRoutines(): [Affichage, (a: Partial<Affichage>) => void] {
  const [affichage, setAffichage] = useState<Affichage>(DEFAUT);
  useEffect(() => {
    void AsyncStorage.getItem(CLE).then((g) => setAffichage(lu(g)));
  }, []);
  const regler = (a: Partial<Affichage>) =>
    setAffichage((avant) => {
      const apres = { ...avant, ...a };
      void AsyncStorage.setItem(CLE, JSON.stringify(apres));
      return apres;
    });
  return [affichage, regler];
}

/**
 * Les routines dans l'ordre choisi. « Récentes » : la dernière faite en tête,
 * les jamais faites à la fin dans leur ordre. « Ton ordre » : celui de l'éditeur.
 */
export function trierRoutines(routines: RoutineResume[], tri: TriRoutines): RoutineResume[] {
  if (tri === "perso") return routines;
  if (tri === "alphabetique") {
    return [...routines].sort((a, b) => a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
  }
  const quand = (r: RoutineResume) => (r.derniereSeance ? Date.parse(r.derniereSeance) : -1);
  return [...routines].sort((a, b) => quand(b) - quand(a));
}
