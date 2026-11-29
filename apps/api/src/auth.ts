import "./env.js";

import { expo } from "@better-auth/expo";
import { prisma } from "@better-lift/db";
import { estCompteDemo, MESSAGE_DEMO } from "@better-lift/shared";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";

/**
 * Les actions de compte refusées au compte de démonstration. Ses identifiants
 * sont publics : un visiteur qui changerait le mot de passe, le nom ou l'e-mail,
 * supprimerait le compte ou révoquerait les sessions fermerait la démo aux
 * autres. `/sign-out` reste permis : il ne touche que sa propre session.
 */
export const CHEMINS_COMPTE = [
  "/change-password",
  "/update-user",
  "/change-email",
  "/delete-user",
  "/revoke-session",
  "/revoke-sessions",
  "/revoke-other-sessions",
] as const;
const CHEMINS_COMPTE_REFUSES: ReadonlySet<string> = new Set(CHEMINS_COMPTE);

// Pas d'inscription : il n'existe que le compte de l'auteur et la démo, que
// `pnpm db:demo` crée en base sans passer par Better Auth.
const MESSAGE_SANS_INSCRIPTION = "La création de compte est fermée.";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  // Le plugin serveur du mobile : il fait accepter le schéma de l'application
  // comme origine, et sert le jeton porteur là où le web reçoit un cookie.
  plugins: [expo()],

  // La limitation des tentatives vit EN BASE : sur Vercel, chaque instance de la
  // fonction a sa propre mémoire, et le stockage par défaut (mémoire) ne
  // limitait donc rien. Active en production seulement (défaut de Better Auth).
  // L'IP vient de `x-forwarded-for`, que Vercel réécrit en une seule valeur.
  rateLimit: {
    storage: "database",
    // Plus strict que le défaut (3 par 10 s) : 5 essais de mot de passe par
    // minute et par IP. Les 2–3 comptes n'en ont jamais besoin de plus.
    customRules: { "/sign-in/email": { window: 60, max: 5 } },
  },

  trustedOrigins: [
    "http://localhost:3000",
    "better-lift://",
    // Le schéma `exp://` d'Expo Go n'est de confiance QU'en développement.
    ...(process.env.NODE_ENV !== "production" ? ["exp://", "exp://**"] : []),
  ],

  // LE garde, au-delà de `disableSignUp` : lié à la création d'un utilisateur,
  // il vaut pour tout chemin présent ou futur — y compris un fournisseur OAuth
  // ajouté plus tard, dont l'inscription implicite passerait à côté.
  databaseHooks: {
    user: {
      create: {
        before: async () => {
          throw new APIError("FORBIDDEN", { message: MESSAGE_SANS_INSCRIPTION });
        },
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (CHEMINS_COMPTE_REFUSES.has(ctx.path)) {
        const session = await getSessionFromCtx(ctx);
        if (estCompteDemo(session?.user.email)) {
          throw new APIError("FORBIDDEN", { message: MESSAGE_DEMO });
        }
      }
    }),
  },
});
