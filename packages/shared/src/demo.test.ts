import { describe, expect, it } from "vitest";
import { COMPTE_DEMO, estCompteDemo, MESSAGE_DEMO } from "./demo.js";

describe("estCompteDemo", () => {
  it("reconnaît l'adresse de la démo, sans tenir compte de la casse ni des espaces", () => {
    expect(estCompteDemo(COMPTE_DEMO.email)).toBe(true);
    expect(estCompteDemo(" Demo@Better-Lift.local ")).toBe(true);
  });

  it("ne reconnaît aucune autre adresse", () => {
    expect(estCompteDemo("autre@example.com")).toBe(false);
    expect(estCompteDemo(null)).toBe(false);
    expect(estCompteDemo(undefined)).toBe(false);
    expect(estCompteDemo("")).toBe(false);
  });

  it("porte le message du refus", () => {
    expect(MESSAGE_DEMO).toBe("La démo est en lecture seule.");
  });
});
