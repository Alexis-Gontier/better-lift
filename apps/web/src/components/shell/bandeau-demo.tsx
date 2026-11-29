import { Eye } from "lucide-react";

/**
 * Sous l'en-tête, tant que le compte de démonstration est ouvert : on peut tout regarder, et
 * l'API refuse toute écriture (403). Sans ce bandeau, chaque refus aurait l'air d'une panne.
 */
export function BandeauDemo() {
  return (
    <div
      role="status"
      className="flex items-center gap-2 border-b bg-muted px-4 py-2 text-muted-foreground text-sm"
    >
      <Eye className="size-4 shrink-0" aria-hidden />
      <span>
        <span className="font-medium text-foreground">Démo : lecture seule.</span> Rien de ce que
        vous changez n'est enregistré.
      </span>
    </div>
  );
}
