import { Dumbbell, History, ListChecks, type LucideIcon } from "lucide-react";
import type { FileRouteTypes } from "@/routeTree.gen";

type NavItem = { title: string; to: FileRouteTypes["to"]; icon: LucideIcon };

/** La barre latérale, en groupes titrés : s'entraîner d'abord, la bibliothèque ensuite. */
export const NAV_GROUPS: { titre: string; items: NavItem[] }[] = [
  {
    titre: "Entraînement",
    items: [
      { title: "Routines", to: "/routines", icon: ListChecks },
      { title: "Historique", to: "/history", icon: History },
    ],
  },
  {
    titre: "Bibliothèque",
    items: [{ title: "Exercices", to: "/exercises", icon: Dumbbell }],
  },
];

/** Toutes les pages de la barre, à plat : la palette de recherche les propose. */
export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
