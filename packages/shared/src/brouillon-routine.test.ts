import { describe, expect, it } from "vitest";
import {
  ajouterExercices,
  ajouterSerieBrouillon,
  type Brouillon,
  brouillonValide,
  chargeInvalide,
  empreinte,
  modifierRepos,
  modifierSerieBrouillon,
  nouvelExercice,
  remplacerExerciceBrouillon,
  repsInvalides,
  retirerExerciceBrouillon,
  retirerSerieBrouillon,
  versBrouillon,
  versSaisie,
} from "./brouillon-routine.js";
import type { RoutineDetail } from "./routines.js";

const routine: RoutineDetail = {
  id: "r1",
  nom: "Push",
  note: null,
  dossierId: null,
  exercices: [
    {
      slug: "barbell-bench-press",
      nom: "Développé couché à la barre",
      image: "https://cdn.example/images/0025.jpg",
      musclePrincipal: "Pectoraux",
      musclesSecondaires: ["Triceps"],
      reposSec: 180,
      series: [
        { type: "ECHAUFFEMENT", repsCible: 10, chargeCibleKg: 40 },
        { type: "NORMALE", repsCible: 6, chargeCibleKg: 82.5 },
      ],
    },
  ],
};

const valide = (b: Brouillon) => brouillonValide(b, "metric");

describe("versBrouillon / versSaisie", () => {
  it("fait l'aller-retour sans rien perdre", () => {
    const b = versBrouillon(routine, "metric");
    expect(b.exercices[0]?.series[1]).toEqual({ type: "NORMALE", reps: "6", charge: "82,5" });
    expect(versSaisie(b, "metric")).toEqual({
      nom: "Push",
      note: null,
      dossierId: null,
      exercices: [
        {
          slug: "barbell-bench-press",
          reposSec: 180,
          supersetGroupe: null,
          series: [
            { type: "ECHAUFFEMENT", repsCible: 10, chargeCibleKg: 40 },
            { type: "NORMALE", repsCible: 6, chargeCibleKg: 82.5 },
          ],
        },
      ],
    });
  });

  it("part d'une routine vide quand il n'y a rien à modifier", () => {
    expect(versBrouillon(null, "metric")).toEqual({
      nom: "",
      note: "",
      dossierId: null,
      exercices: [],
    });
  });

  it("rend vide ce qui n'est pas saisi", () => {
    const b = versBrouillon(routine, "metric");
    const e = b.exercices[0];
    if (!e) throw new Error("exercice manquant");
    e.repos = "";
    e.series = [{ type: "NORMALE", reps: "", charge: "" }];
    expect(versSaisie(b, "metric").exercices[0]).toEqual({
      slug: "barbell-bench-press",
      reposSec: null,
      supersetGroupe: null,
      series: [{ type: "NORMALE", repsCible: null, chargeCibleKg: null }],
    });
  });
});

describe("validation", () => {
  it("refuse une charge illisible, des reps ou un repos hors bornes", () => {
    expect(chargeInvalide("82,", "metric")).toBe(true);
    expect(chargeInvalide("82,5", "metric")).toBe(false);
    expect(repsInvalides("1000")).toBe(true);
    expect(repsInvalides("12")).toBe(false);

    const b = versBrouillon(routine, "metric");
    const e = b.exercices[0];
    if (!e) throw new Error("exercice manquant");
    e.repos = "3601";
    expect(valide(b)).toBe(false);
  });

  it("exige un nom et au moins un exercice", () => {
    expect(valide({ nom: "", exercices: [nouvelExercice("a", "A")] })).toBe(false);
    expect(valide({ nom: "Push", exercices: [] })).toBe(false);
    expect(valide({ nom: "Push", exercices: [nouvelExercice("a", "A")] })).toBe(true);
  });
});

describe("nouvelExercice et empreinte", () => {
  it("ajoute trois séries normales vides, et une clé propre à chaque ajout", () => {
    const a = nouvelExercice("pull-up", "Traction", null);
    const b = nouvelExercice("pull-up", "Traction", null);
    expect(a.series).toEqual([
      { type: "NORMALE", reps: "", charge: "" },
      { type: "NORMALE", reps: "", charge: "" },
      { type: "NORMALE", reps: "", charge: "" },
    ]);
    expect(a.cle).not.toBe(b.cle);
  });

  it("ignore les clés locales", () => {
    expect(empreinte(versBrouillon(routine, "metric"))).toBe(
      empreinte(versBrouillon(routine, "metric")),
    );
  });
});

describe("supersets dans le brouillon", () => {
  const exo = (slug: string, g?: number | null): RoutineDetail["exercices"][number] => ({
    slug,
    nom: slug,
    image: null,
    musclePrincipal: "Pectoraux",
    musclesSecondaires: [],
    reposSec: null,
    ...(g === undefined ? {} : { supersetGroupe: g }),
    series: [{ type: "NORMALE", repsCible: 8, chargeCibleKg: null }],
  });
  const de = (...exercices: RoutineDetail["exercices"]) =>
    versBrouillon({ id: "r", nom: "R", exercices }, "metric");

  it("versBrouillon lit le groupe, absent = null", () => {
    expect(de(exo("a", 1), exo("b", 1), exo("c")).exercices.map((e) => e.supersetGroupe)).toEqual([
      1,
      1,
      null,
    ]);
  });
  it("nouvelExercice est hors groupe", () => {
    expect(nouvelExercice("a", "A").supersetGroupe).toBeNull();
  });
  it("versSaisie envoie des groupes normalisés", () => {
    const b = de(exo("a", 7), exo("b", 7), exo("c", 3));
    expect(versSaisie(b, "metric").exercices.map((e) => e.supersetGroupe)).toEqual([1, 1, null]);
  });
  it("l'empreinte change quand un groupe change", () => {
    const b = de(exo("a", null), exo("b", null));
    const lie = { ...b, exercices: b.exercices.map((e) => ({ ...e, supersetGroupe: 1 })) };
    expect(empreinte(lie)).not.toBe(empreinte(b));
  });
});

describe("note et dossier", () => {
  it("font l'aller-retour, la note blanche devenant null", () => {
    const b = versBrouillon({ ...routine, note: "Lent en excentrique", dossierId: "d1" }, "metric");
    expect(b.note).toBe("Lent en excentrique");
    expect(b.dossierId).toBe("d1");
    expect(versSaisie(b, "metric")).toMatchObject({ note: "Lent en excentrique", dossierId: "d1" });
    expect(versSaisie({ ...b, note: "  " }, "metric").note).toBeNull();
  });

  it("ce que le détail ne portait pas n'est pas envoyé : le serveur le garde", () => {
    const { note: _n, dossierId: _d, ...ancien } = routine;
    const s = versSaisie(versBrouillon(ancien, "metric"), "metric");
    expect("note" in s).toBe(false);
    expect("dossierId" in s).toBe(false);
  });

  it("un brouillon neuf n'a ni note ni dossier", () => {
    expect(versBrouillon(null, "metric")).toMatchObject({ note: "", dossierId: null });
  });
});

describe("opérations du brouillon", () => {
  const banc = { slug: "barbell-bench-press", nom: "Développé couché", image: null };
  const curl = { slug: "barbell-curl", nom: "Curl à la barre", image: "https://cdn.example/c.jpg" };
  const avec = (b: Brouillon): Brouillon => JSON.parse(JSON.stringify(b));
  /** Le premier exercice ; le test échoue net s'il manque. */
  const premier = (b: Brouillon) => {
    const e = b.exercices[0];
    if (!e) throw new Error("aucun exercice");
    return e;
  };

  it("ajoute deux fois le même exercice comme deux entrées distinctes", () => {
    const vide = versBrouillon(null, "metric");
    const b = ajouterExercices(vide, [banc, banc]);
    expect(b.exercices).toHaveLength(2);
    expect(b.exercices[0]?.cle).not.toBe(b.exercices[1]?.cle);
    expect(b.exercices.every((e) => e.series.length === 3)).toBe(true);
    expect(vide.exercices).toHaveLength(0);
  });

  it("retirer un exercice d'un superset de deux défait le groupe", () => {
    const base = ajouterExercices(versBrouillon(null, "metric"), [banc, curl]);
    const lie: Brouillon = {
      ...base,
      exercices: base.exercices.map((e) => ({ ...e, supersetGroupe: 0 })),
    };
    const copie = avec(lie);
    const b = retirerExerciceBrouillon(lie, 0);
    expect(b.exercices).toHaveLength(1);
    expect(b.exercices[0]?.slug).toBe("barbell-curl");
    expect(b.exercices[0]?.supersetGroupe).toBeNull();
    expect(lie).toEqual(copie);
  });

  it("remplacer garde la forme et efface les valeurs", () => {
    const lu = versBrouillon(routine, "metric");
    const avant = { ...premier(lu), supersetGroupe: 1 };
    const b0: Brouillon = { ...lu, exercices: [avant] };
    const copie = avec(b0);
    const e = premier(remplacerExerciceBrouillon(b0, 0, curl));
    expect(e).toMatchObject({
      cle: avant.cle,
      repos: "180",
      supersetGroupe: 1,
      slug: "barbell-curl",
      nom: "Curl à la barre",
      image: "https://cdn.example/c.jpg",
    });
    expect(e.series).toEqual([
      { type: "ECHAUFFEMENT", reps: "", charge: "" },
      { type: "NORMALE", reps: "", charge: "" },
    ]);
    expect(b0).toEqual(copie);
  });

  it("ajouter une série copie la dernière en série normale", () => {
    const lu = versBrouillon(routine, "metric");
    const un: Brouillon = {
      ...lu,
      exercices: [{ ...premier(lu), series: premier(lu).series.slice(0, 1) }],
    };
    const b = ajouterSerieBrouillon(un, 0);
    expect(b.exercices[0]?.series[1]).toEqual({ type: "NORMALE", reps: "10", charge: "40" });
    expect(un.exercices[0]?.series).toHaveLength(1);
  });

  it("ajouter une série à un exercice sans série en crée une vide", () => {
    const lu = versBrouillon(routine, "metric");
    const sans: Brouillon = { ...lu, exercices: [{ ...premier(lu), series: [] }] };
    expect(ajouterSerieBrouillon(sans, 0).exercices[0]?.series).toEqual([
      { type: "NORMALE", reps: "", charge: "" },
    ]);
  });

  it("sans série, la routine ne peut plus s'enregistrer", () => {
    let b = versBrouillon(routine, "metric");
    b = retirerSerieBrouillon(b, 0, 1);
    expect(valide(b)).toBe(true);
    b = retirerSerieBrouillon(b, 0, 0);
    expect(b.exercices[0]?.series).toHaveLength(0);
    expect(valide(b)).toBe(false);
  });

  it("modifier une série ne touche qu'elle", () => {
    const lu = versBrouillon(routine, "metric");
    const copie = avec(lu);
    const b = modifierSerieBrouillon(lu, 0, 1, { charge: "85" });
    expect(b.exercices[0]?.series).toEqual([
      { type: "ECHAUFFEMENT", reps: "10", charge: "40" },
      { type: "NORMALE", reps: "6", charge: "85" },
    ]);
    expect(lu).toEqual(copie);
  });

  it("modifier le repos ne touche que cet exercice", () => {
    const lu = ajouterExercices(versBrouillon(routine, "metric"), [curl]);
    const b = modifierRepos(lu, 1, "90");
    expect(b.exercices.map((e) => e.repos)).toEqual(["180", "90"]);
    expect(lu.exercices[1]?.repos).toBe("");
  });
});
