import { cleJour, formatHeure } from "@better-lift/shared";
import { describe, expect, it } from "vitest";
import { FUSEAU_DEMO, seancesDemo } from "./donnees.js";

// Un dimanche soir d'hiver à Paris, déjà lundi en UTC : le piège des fuseaux.
const AUJOURDHUI = new Date("2026-11-29T23:30:00Z");

const chargeDuCouche = (s: ReturnType<typeof seancesDemo>[number]) =>
  s.exercices.find((e) => e.slug === "barbell-bench-press")?.series.at(-1)?.chargeKg ?? 0;

describe("seancesDemo", () => {
  const seances = seancesDemo(AUJOURDHUI);

  it("donne six semaines de trois séances", () => {
    expect(seances).toHaveLength(18);
  });

  it("finit la veille, jour civil de Paris", () => {
    // 23 h 30 UTC le 29 est déjà le lundi 30 à Paris : la veille est le 29.
    expect(cleJour(seances.at(-1)?.debut ?? "", FUSEAU_DEMO)).toBe("2026-11-29");
    for (const s of seances) expect(Date.parse(s.debut)).toBeLessThan(AUJOURDHUI.getTime());
  });

  it("place chaque séance à 18 h, heure de Paris", () => {
    for (const s of seances) expect(formatHeure(s.debut, FUSEAU_DEMO)).toBe("18:00");
  });

  it("monte la charge du développé couché", () => {
    const pousses = seances.filter((s) => s.routine === "Push");
    const [premiere] = pousses;
    const derniere = pousses.at(-1);
    if (!premiere || !derniere) throw new Error("aucune séance Push");
    expect(chargeDuCouche(derniere)).toBeGreaterThan(chargeDuCouche(premiere));
  });

  it("range les séances de la plus ancienne à la plus récente", () => {
    const debuts = seances.map((s) => Date.parse(s.debut));
    expect([...debuts].sort((a, b) => a - b)).toEqual(debuts);
  });
});
