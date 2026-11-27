import type { IconeRoutine } from "@better-lift/shared";
import {
  Activity,
  BicepsFlexed,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  type LucideIcon,
  Mountain,
  Rocket,
  Target,
  Timer,
  Trophy,
  Zap,
} from "lucide-react-native";

/** Le dessin de chaque icône de routine ; le web porte la même table avec `lucide-react`. */
export const DESSINS_ICONE: Record<IconeRoutine, LucideIcon> = {
  haltere: Dumbbell,
  biceps: BicepsFlexed,
  pas: Footprints,
  flamme: Flame,
  eclair: Zap,
  coeur: HeartPulse,
  montagne: Mountain,
  cible: Target,
  pouls: Activity,
  trophee: Trophy,
  chrono: Timer,
  fusee: Rocket,
};

/** L'icône d'une routine ; sans icône choisie, l'haltère. */
export const dessinIcone = (icone: IconeRoutine | null | undefined): LucideIcon =>
  icone ? DESSINS_ICONE[icone] : Dumbbell;
