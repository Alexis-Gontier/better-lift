import { estCompteDemo } from "@better-lift/shared";
import { authClient } from "@/lib/auth-client";

/**
 * Le compte ouvert est-il la démo ? L'API refuse déjà ses écritures ; l'écran
 * s'en sert pour le dire, et pour ne pas mettre en file une séance refusée.
 */
export function useEstDemo(): boolean {
  const { data } = authClient.useSession();
  return estCompteDemo(data?.user.email);
}
