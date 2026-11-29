import { describe, expect, it } from "vitest";
import { messageAuth } from "./messages";

describe("messageAuth", () => {
  it("dit le serveur injoignable, et la limite de tentatives", () => {
    expect(messageAuth(0)).toContain("injoignable");
    expect(messageAuth(429)).toContain("Trop de tentatives");
  });

  it("ne dit jamais lequel des deux est faux", () => {
    expect(messageAuth(401)).toBe("E-mail ou mot de passe incorrect.");
  });
});
