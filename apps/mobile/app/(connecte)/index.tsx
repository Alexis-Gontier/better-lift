import { Ecran } from "@/components/ui/ecran";
import { Vide } from "@/components/ui/etats";
import { TitreOnglet } from "@/components/ui/titre-onglet";

/**
 * L'Accueil, laissé vide le temps de la refonte : il fera le point (la semaine face à
 * l'objectif, la dernière séance). Les routines ont leur onglet, les chiffres le leur.
 */
export default function Accueil() {
  return (
    <Ecran className="flex-1 bg-background" edges={["top"]}>
      <TitreOnglet titre="Accueil" />
      <Vide titre="Bientôt ici" message="Le point sur ta semaine. En attendant : Routines." />
    </Ecran>
  );
}
