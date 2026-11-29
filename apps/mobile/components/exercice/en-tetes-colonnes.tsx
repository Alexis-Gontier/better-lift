import { Check } from "lucide-react-native";
import { View } from "react-native";
import { PLAFOND_TEXTE_DENSE } from "@/components/seance/texte-dense";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { UNITE } from "@/lib/unites";
import { cn } from "@/lib/utils";

/**
 * Les en-têtes du tableau des séries, aux largeurs des lignes : Série, [Précédent], kg,
 * Reps, [✓]. L'éditeur de routine n'a ni « précédent » ni coche.
 */
export function EnTetesColonnes({ precedent, coche }: { precedent: boolean; coche: boolean }) {
  return (
    <View className="mt-1 flex-row items-center gap-2 px-1">
      <Colonne className="w-10">Série</Colonne>
      {precedent ? <Colonne className="flex-[1.25] text-left">Précédent</Colonne> : null}
      <Colonne className="flex-1">{UNITE}</Colonne>
      <Colonne className="flex-1">Reps</Colonne>
      {coche ? (
        <View className="w-10 items-center">
          <Icon as={Check} className="size-3.5 text-muted-foreground" strokeWidth={3} />
        </View>
      ) : null}
    </View>
  );
}

function Colonne({ className, children }: { className: string; children: string }) {
  return (
    <Text
      maxFontSizeMultiplier={PLAFOND_TEXTE_DENSE}
      numberOfLines={1}
      adjustsFontSizeToFit
      className={cn("text-center font-semibold text-muted-foreground text-xs uppercase", className)}
    >
      {children}
    </Text>
  );
}
