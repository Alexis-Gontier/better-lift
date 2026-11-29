import { ICONES_ROUTINE, type IconeRoutine } from "@better-lift/shared";
import { Pressable, View } from "react-native";
import { FeuilleBasse } from "@/components/ui/feuille-basse";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { DESSINS_ICONE } from "@/lib/icones-routine";
import { cn } from "@/lib/utils";

/**
 * La feuille qui choisit l'icône d'une routine : une grille de quatre, l'icône en
 * vigueur cernée du bleu d'action. Choisir ferme la feuille.
 */
export function ChoixIcone({
  visible,
  actuelle,
  onChoisir,
  onFermer,
}: {
  visible: boolean;
  actuelle: IconeRoutine | null;
  onChoisir: (icone: IconeRoutine) => void;
  onFermer: () => void;
}) {
  return (
    <FeuilleBasse visible={visible} onFermer={onFermer}>
      <Text className="px-3 py-2 text-muted-foreground text-sm" accessibilityRole="header">
        Icône de la routine
      </Text>
      <View className="flex-row flex-wrap px-1 pb-2">
        {ICONES_ROUTINE.map((icone) => {
          const choisie = icone === (actuelle ?? "haltere");
          return (
            <View key={icone} className="w-1/4 p-1.5">
              <Pressable
                onPress={() => {
                  onFermer();
                  onChoisir(icone);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Icône ${icone}`}
                accessibilityState={{ selected: choisie }}
                className={cn(
                  "aspect-square items-center justify-center rounded-2xl border-2 bg-secondary active:opacity-60",
                  choisie ? "border-primary" : "border-transparent",
                )}
              >
                <Icon as={DESSINS_ICONE[icone]} className="size-8 text-foreground" />
              </Pressable>
            </View>
          );
        })}
      </View>
    </FeuilleBasse>
  );
}
