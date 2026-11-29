/**
 * Le message à montrer pour un échec de connexion. On ne dit jamais lequel
 * des deux champs est faux ; la limite de tentatives (table `rateLimit`) rend son propre
 * message. Statut 0 : la requête n'a pas atteint le serveur.
 */
export function messageAuth(statut: number): string {
  if (statut === 0) return "Le serveur est injoignable. Vérifiez votre connexion, puis réessayez.";
  if (statut === 429) return "Trop de tentatives. Réessayez dans un moment.";
  return "E-mail ou mot de passe incorrect.";
}
