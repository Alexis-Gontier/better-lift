import { Eye } from "lucide-react-native";
import { View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

/** Sur le compte de démonstration : rien de ce qu'on change n'est gardé. */
export function BandeauDemo() {
  return (
    <View
      accessibilityRole="text"
      className="mx-2 mb-2 flex-row items-center gap-2 rounded-xl bg-muted px-3 py-2"
    >
      <Icon as={Eye} className="size-4 text-muted-foreground" />
      <Text className="flex-1 text-muted-foreground text-sm">
        Démo : lecture seule. Rien de ce que tu changes n'est enregistré.
      </Text>
    </View>
  );
}
