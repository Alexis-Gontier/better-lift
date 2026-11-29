import { estCompteDemo, MESSAGE_DEMO } from "@better-lift/shared";
import { createMiddleware } from "hono/factory";

/** Ce que le middleware sait lire d'une session : l'identifiant, et l'e-mail pour la démo. */
export type LireSession = (
  headers: Headers,
) => Promise<{ user: { id: string; email?: string } } | null>;

// Les méthodes qui ne changent rien : les seules permises au compte de démonstration.
const METHODES_SURES = new Set(["GET", "HEAD", "OPTIONS"]);

export type VariablesSession = { userId: string };

/**
 * Exige une session, et pose `userId` dans le contexte.
 *
 * Le lecteur est INJECTÉ : ce module n'importe pas Better Auth, dont la
 * construction exige un secret et une base. Les tests passent un lecteur simulé ;
 * `app.ts` branche le vrai. Sans session : 401, et la route n'est jamais atteinte.
 *
 * Le compte de démonstration est en lecture seule ICI, en un seul endroit : toute
 * écriture répond 403 avant la route, y compris sur une route ajoutée plus tard.
 */
export function exigerSession(lire: LireSession) {
  return createMiddleware<{ Variables: VariablesSession }>(async (c, next) => {
    const session = await lire(c.req.raw.headers);
    if (!session) return c.json({ erreur: "Connexion requise." }, 401);
    if (estCompteDemo(session.user.email) && !METHODES_SURES.has(c.req.method)) {
      return c.json({ erreur: MESSAGE_DEMO }, 403);
    }
    c.set("userId", session.user.id);
    await next();
  });
}
