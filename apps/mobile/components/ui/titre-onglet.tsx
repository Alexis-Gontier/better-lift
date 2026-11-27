import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";

/** L'en-tête d'un onglet : un grand titre gras, à la Spotify, et ses actions à droite. */
export function TitreOnglet({ titre, actions }: { titre: string; actions?: ReactNode }) {
  return (
    <View className="flex-row items-center justify-between gap-2 pt-4 pr-2 pb-3 pl-4">
      <Text className="font-bold text-3xl tracking-tight" accessibilityRole="header">
        {titre}
      </Text>
      {actions ? <View className="flex-row items-center">{actions}</View> : null}
    </View>
  );
}
