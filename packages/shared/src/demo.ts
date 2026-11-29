/**
 * Le compte de démonstration, ouvert à tous et en lecture seule.
 *
 * Ses identifiants sont PUBLICS : le bouton « Essayer la démo » les envoie tels
 * quels. Ce qui protège la démo n'est donc pas le secret mais la lecture seule,
 * appliquée par l'API (`exigerSession` et les actions de compte de Better Auth).
 * Le compte est créé et rempli par `pnpm db:demo`, jamais par l'inscription.
 */
export const COMPTE_DEMO = {
  email: "demo@better-lift.local",
  motDePasse: "demo-better-lift",
} as const;

export const MESSAGE_DEMO = "La démo est en lecture seule.";

export function estCompteDemo(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === COMPTE_DEMO.email;
}
