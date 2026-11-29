import { COMPTE_DEMO, MESSAGE_DEMO } from "@better-lift/shared";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { exigerSession, type LireSession } from "./session.js";

const monter = (lire: LireSession) =>
  new Hono().use(exigerSession(lire)).get("/", (c) => c.json({ userId: c.get("userId") }));

describe("exigerSession", () => {
  it("rend 401 sans session", async () => {
    const res = await monter(async () => null).request("/");
    expect(res.status).toBe(401);
  });

  it("pose l'identifiant de l'utilisateur dans le contexte", async () => {
    const res = await monter(async () => ({ user: { id: "u1" } })).request("/");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: "u1" });
  });

  it("transmet les en-têtes de la requête au lecteur", async () => {
    let cookie: string | null = null;
    await monter(async (h) => {
      cookie = h.get("cookie");
      return null;
    }).request("/", { headers: { cookie: "session=abc" } });
    expect(cookie).toBe("session=abc");
  });

  describe("le compte de démonstration", () => {
    const demo: LireSession = async () => ({ user: { id: "d1", email: COMPTE_DEMO.email } });
    const normal: LireSession = async () => ({ user: { id: "u1", email: "u1@example.com" } });
    const monterEcriture = (lire: LireSession) => {
      let atteinte = false;
      const app = new Hono().use(exigerSession(lire)).all("/", (c) => {
        atteinte = true;
        return c.json({ ok: true });
      });
      return { app, atteinte: () => atteinte };
    };

    it.each(["POST", "PUT", "PATCH", "DELETE"])(
      "refuse %s avec 403 sans atteindre la route",
      async (method) => {
        const { app, atteinte } = monterEcriture(demo);
        const res = await app.request("/", { method });
        expect(res.status).toBe(403);
        expect(await res.json()).toEqual({ erreur: MESSAGE_DEMO });
        expect(atteinte()).toBe(false);
      },
    );

    it.each(["GET", "HEAD", "OPTIONS"])("laisse passer %s", async (method) => {
      const { app, atteinte } = monterEcriture(demo);
      const res = await app.request("/", { method });
      expect(res.status).toBe(200);
      expect(atteinte()).toBe(true);
    });

    it("laisse écrire un compte ordinaire", async () => {
      const { app, atteinte } = monterEcriture(normal);
      const res = await app.request("/", { method: "POST" });
      expect(res.status).toBe(200);
      expect(atteinte()).toBe(true);
    });
  });
});
