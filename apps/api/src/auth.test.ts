import { beforeAll, describe, expect, it, vi } from "vitest";

// L'instance lit son secret et son URL au chargement du module : les variables
// doivent donc être posées AVANT l'import, d'où `vi.hoisted` et l'import
// dynamique dans `beforeAll`.
vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET = "secret-de-test-uniquement-pour-vitest";
  process.env.BETTER_AUTH_URL = "http://localhost:3001";
});

let app: typeof import("./app.js").default;

beforeAll(async () => {
  app = (await import("./app.js")).default;
});

describe("il n'y a pas d'inscription", () => {
  it("refuse toute création de compte par e-mail", async () => {
    const res = await app.request("/api/auth/sign-up/email", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({
        email: "inconnu@example.com",
        password: "motdepasse-assez-long",
        name: "Inconnu",
      }),
    });

    expect(res.status).toBe(400);
    const corps = (await res.json()) as { code?: string };
    expect(corps.code).toBe("EMAIL_PASSWORD_SIGN_UP_DISABLED");
  });
});

describe("le compte de démonstration ne touche pas à son compte", () => {
  it("garde les actions qui fermeraient la démo aux autres, et laisse la déconnexion", async () => {
    const { CHEMINS_COMPTE } = await import("./auth.js");
    expect([...CHEMINS_COMPTE].sort()).toEqual(
      [
        "/change-email",
        "/change-password",
        "/delete-user",
        "/revoke-other-sessions",
        "/revoke-session",
        "/revoke-sessions",
        "/update-user",
      ].sort(),
    );
    expect(CHEMINS_COMPTE).not.toContain("/sign-out");
  });

  it("laisse un visiteur sans session recevoir le refus ordinaire", async () => {
    const res = await app.request("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ currentPassword: "a", newPassword: "bbbbbbbbbb" }),
    });
    expect(res.status).toBe(401);
  });
});
