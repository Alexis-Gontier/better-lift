import { Image } from "expo-image";
import { Dumbbell, EllipsisVertical } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";

/**
 * L'en-tête d'un exercice, en séance comme dans l'éditeur : la vignette et le nom, qui
 * ouvrent la page de l'exercice comme Hevy, et le menu ⋮ des actions rares.
 */
export function EnTeteExercice({
  nom,
  image,
  onOuvrir,
  onMenu,
}: {
  nom: string;
  image: string | null;
  /** Absent : la vignette et le nom ne réagissent pas. */
  onOuvrir?: () => void;
  onMenu: () => void;
}) {
  return (
    <View className="flex-row items-center gap-3">
      <Pressable
        onPress={onOuvrir}
        disabled={!onOuvrir}
        accessibilityRole={onOuvrir ? "button" : undefined}
        accessibilityHint={onOuvrir ? "Ouvre la page de l'exercice" : undefined}
        className="min-h-14 flex-1 flex-row items-center gap-4 active:opacity-60"
      >
        {image ? (
          // Fond blanc : les images du catalogue sont dessinées sur blanc. En vignette,
          // l'animation distrait : elle ne joue pas.
          <View className="size-14 overflow-hidden rounded-lg bg-white">
            <Image
              source={{ uri: image }}
              style={{ width: 56, height: 56 }}
              contentFit="cover"
              cachePolicy="disk"
              autoplay={false}
            />
          </View>
        ) : (
          <View className="size-14 items-center justify-center rounded-lg bg-secondary">
            <Icon as={Dumbbell} className="size-6 text-muted-foreground" />
          </View>
        )}
        <Text className="flex-1 font-bold text-base" numberOfLines={2}>
          {nom}
        </Text>
      </Pressable>
      <Button
        variant="ghost"
        size="icon"
        className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
        onPress={onMenu}
        accessibilityLabel={`Actions pour ${nom}`}
      >
        <Icon as={EllipsisVertical} className="size-6 text-foreground" />
      </Button>
    </View>
  );
}
