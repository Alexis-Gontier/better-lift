import { useRouter } from "expo-router";
import { GripVertical } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import DraggableFlatList, { ScaleDecorator } from "react-native-draggable-flatlist";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { lireReorganisation } from "@/lib/reorganisation";
import { cn } from "@/lib/utils";

/**
 * Réorganiser des exercices — de la séance ou de l'éditeur de routine : une liste compacte,
 * sans les séries, où l'on glisse un exercice par sa poignée — ou par un appui long. Chaque
 * dépôt s'applique aussitôt chez l'appelant (`lib/reorganisation.ts`).
 */
export default function Reorganiser() {
  const router = useRouter();
  const [reorganisation] = useState(lireReorganisation);
  const [elements, setElements] = useState(() => reorganisation?.elements ?? []);
  // Rouvert sans appelant (rechargement à chaud) : rien à réorganiser.
  useEffect(() => {
    if (!reorganisation) router.back();
  }, [reorganisation, router]);
  if (!reorganisation) return <Ecran className="flex-1 bg-background" />;

  return (
    <Ecran className="flex-1 bg-background" edges={["top", "bottom"]}>
      <View className="h-14 flex-row items-center px-4">
        <Text className="flex-1 font-bold text-xl" accessibilityRole="header">
          Réorganiser
        </Text>
        <Button className="h-10 rounded-full px-5" onPress={() => router.back()}>
          <Text className="font-semibold">OK</Text>
        </Button>
      </View>
      <Text className="px-4 pb-2 text-muted-foreground text-sm">
        Glisse un exercice par sa poignée pour le déplacer.
      </Text>
      <DraggableFlatList
        data={elements}
        keyExtractor={(x) => x.cle}
        onDragEnd={({ from, to }) => {
          if (from !== to) setElements(reorganisation.deplacer(from, to));
        }}
        renderItem={({ item, drag, isActive }) => (
          <ScaleDecorator>
            <Pressable
              onLongPress={drag}
              delayLongPress={200}
              disabled={isActive}
              className={cn(
                "min-h-14 flex-row items-center gap-3 bg-background pl-4",
                isActive && "bg-secondary",
              )}
            >
              {item.lettre ? (
                <Text
                  className="min-w-3 font-bold text-muted-foreground text-sm"
                  accessibilityLabel={`Superset ${item.lettre}`}
                >
                  {item.lettre}
                </Text>
              ) : null}
              <Text className="flex-1 font-semibold text-base" numberOfLines={1}>
                {item.nom}
              </Text>
              <Text className="text-muted-foreground text-sm">
                {item.nbSeries} {item.nbSeries > 1 ? "séries" : "série"}
              </Text>
              <Pressable
                onPressIn={drag}
                hitSlop={8}
                className="h-13 w-11 items-center justify-center"
                accessibilityLabel={`Déplacer ${item.nom}`}
              >
                <Icon as={GripVertical} className="size-5 text-muted-foreground" />
              </Pressable>
            </Pressable>
          </ScaleDecorator>
        )}
      />
    </Ecran>
  );
}
