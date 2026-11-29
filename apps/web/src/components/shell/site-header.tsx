import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AppBreadcrumb } from "./app-breadcrumb";

/**
 * Repli de la sidebar et fil d'Ariane, recherche au centre ; le compte vit en pied de barre. La
 * recherche suit la largeur de l'en-tête (`cqw`) ; sous 42 rem elle laisse place à une loupe à
 * droite, et le raccourci Ctrl K ne s'affiche qu'au large. L'en-tête est le haut de la carte du
 * contenu : il en reprend l'arrondi pour rester collé sans déborder.
 */
export function SiteHeader({ onSearch }: { onSearch: () => void }) {
  return (
    // Un conteneur ne s'interroge pas lui-même : la mise en page vit dans le div intérieur. En
    // flex sous le seuil (le fil d'Ariane prend toute la place), en grille au-dessus.
    <header className="@container/header sticky top-0 z-10 h-12 shrink-0 rounded-t-xl border-b bg-card px-4">
      <div className="@[42rem]/header:grid flex h-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SidebarTrigger
            aria-label="Afficher ou masquer la barre latérale"
            className="-ml-1 shrink-0 text-muted-foreground hover:text-foreground"
          />
          <AppBreadcrumb />
        </div>
        <Button
          variant="outline"
          className="@[42rem]/header:flex hidden w-[clamp(9rem,28cqw,18rem)] justify-start font-normal text-muted-foreground"
          onClick={onSearch}
        >
          <Search />
          Rechercher…
          <KbdGroup className="@[52rem]/header:flex ml-auto hidden">
            <Kbd>Ctrl</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </Button>
        <div className="col-start-3 flex shrink-0 items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="@[42rem]/header:hidden text-muted-foreground"
            aria-label="Rechercher"
            onClick={onSearch}
          >
            <Search />
          </Button>
        </div>
      </div>
    </header>
  );
}
