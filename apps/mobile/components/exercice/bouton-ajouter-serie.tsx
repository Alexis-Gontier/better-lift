import { Plus } from "lucide-react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

/** Pleine largeur, en gris plein : on le trouve sans le chercher, moins fort que la coche. */
export function BoutonAjouterSerie({ onPress }: { onPress: () => void }) {
  return (
    <Button variant="secondary" className="h-11 rounded-full" onPress={onPress}>
      <Icon as={Plus} className="size-4 text-foreground" />
      <Text className="font-semibold">Ajouter une série</Text>
    </Button>
  );
}
