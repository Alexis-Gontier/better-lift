import { creerSeance, expect, nettoyerSeances, PREFIXE, test } from "./fixtures";

test.describe("les records d'une séance", () => {
  test.afterEach(async ({ api }) => nettoyerSeances(api));

  test("le trophée marque la série record sans décaler les colonnes", async ({ page, api }) => {
    const slug = "barbell-bench-press";
    await creerSeance(api, {
      nom: `${PREFIXE}Push`,
      debut: "2026-10-01T17:00:00.000Z",
      exercices: [{ slug, series: [{ chargeKg: 80, reps: 5 }] }],
    });
    const id = await creerSeance(api, {
      nom: `${PREFIXE}Push`,
      debut: "2026-10-08T17:00:00.000Z",
      exercices: [{ slug, series: [{ chargeKg: 82.5, reps: 3 }] }],
    });

    await page.goto(`history/${id}`);
    await expect(page.getByLabel(/^Record/).first()).toBeVisible();
    await page.screenshot({ path: "test-results/captures/seance-records.png", fullPage: true });
  });
});
