import { z } from "zod";
import type { TypeRecord } from "./records.js";

/**
 * Le contrat de `GET /tableau-de-bord` : les FAITS de chaque séance depuis une date. Plus aucun
 * écran ne le lit ; la route reste le temps que les téléphones quittent la version à onglet
 * Progrès.
 */

export const requeteTableauDeBord = z.object({ depuis: z.iso.datetime() });

/** Une série qui a battu au moins un record, à ce moment-là. */
type RecordSeance = {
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
