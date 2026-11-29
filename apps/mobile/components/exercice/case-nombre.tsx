import { type ComponentProps, type RefObject, useEffect } from "react";
import { Keyboard, Pressable, type TextInput, View } from "react-native";
import { PLAFOND_TEXTE_DENSE } from "@/components/seance/texte-dense";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Une case kg ou reps, en séance comme dans l'éditeur : la présentation et ce que fait une
 * case, pas ce qu'elle écrit (chaque écran garde sa logique de valeur).
 *
 * - Bordure de 2 dans tous les états : seule sa couleur change, la case ne bouge pas d'un
 *   pixel. Au repos, un fond plein sans contour ; active, l'encre ; invalide, le rouge.
 * - Le fond plein est monté d'emblée et s'efface (`attenue`, une série faite) : sous
 *   Android, un fond ajouté à une vue déjà affichée perd son arrondi.
 * - Hors édition, un `Pressable` couvre la case : un doigt qui part d'elle pour faire
 *   défiler la page la fait défiler, au lieu d'ouvrir le clavier.
 * - Le retour d'Android ferme le clavier sans quitter la case : le curseur y restait à
 *   clignoter. Clavier fermé, la case lâche le focus (et l'appelant écrit).
 */
export function CaseNombre({
  champ,
  actif,
  invalide,
  attenue = false,
  className,
  ...props
}: Omit<ComponentProps<typeof Input>, "ref"> & {
  champ: RefObject<TextInput | null>;
  /** En cours d'édition (entre `onFocus` et `onEndEditing`). */
  actif: boolean;
  invalide: boolean;
  attenue?: boolean;
}) {
  useEffect(() => {
    if (!actif) return;
    const abonnement = Keyboard.addListener("keyboardDidHide", () => champ.current?.blur());
    return () => abonnement.remove();
  }, [actif, champ]);

  return (
    <View className="h-10 flex-1">
      <View
        className={cn(
          "absolute inset-0 rounded-lg bg-secondary",
          attenue ? "opacity-0" : "opacity-100",
        )}
      />
      <Input
        ref={champ}
        // Natif, au focus : la sélection pilotée par l'état arrivait trop tard au premier
        // toucher, et le curseur tombait au milieu du nombre.
        selectTextOnFocus
        // « ✓ » sur le pavé, comme Hevy : il écrit et ferme.
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        maxFontSizeMultiplier={PLAFOND_TEXTE_DENSE}
        className={cn(
          "h-10 rounded-lg border-2 border-transparent bg-transparent px-1 py-0 text-center font-semibold text-lg leading-6 tabular-nums shadow-none dark:bg-transparent",
          actif && "border-foreground",
          invalide && "border-destructive",
          className,
        )}
        {...props}
      />
      {actif ? null : (
        <Pressable
          onPress={() => champ.current?.focus()}
          className="absolute inset-0"
          accessible={false}
        />
      )}
    </View>
  );
}
