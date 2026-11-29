import type { Timer } from "lucide-react-native";
import { Pressable } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** Une puce arrondie sous le nom d'un exercice (repos, note) ; éteinte, son texte s'efface. */
export function Puce({
  icone,
  texte,
  eteinte,
  libelle,
  onPress,
}: {
  icone: typeof Timer;
  texte: string;
  eteinte: boolean;
  libelle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      // Puce de 32 : 8 au-dessus et dessous pour une cible de 48.
      hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
      className="h-8 max-w-[70%] flex-row items-center gap-1.5 rounded-full bg-secondary px-3 active:opacity-60"
      accessibilityRole="button"
      accessibilityLabel={libelle}
    >
      <Icon as={icone} className="size-3.5 text-muted-foreground" />
      <Text
        numberOfLines={1}
        className={cn("font-medium text-sm", eteinte && "text-muted-foreground")}
      >
        {texte}
      </Text>
    </Pressable>
  );
}
