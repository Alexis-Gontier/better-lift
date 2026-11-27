import { type RoutineDetail, resumeSeries } from "@better-lift/shared";
import { Image } from "expo-image";
import { ChevronRight, Dumbbell } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { SYSTEME_UNITES } from "@/lib/unites";

type Exercice = RoutineDetail["exercices"][number];

/**
 * Un exercice de la page d'une routine, en ligne comme un titre de playlist : la vignette,
 * le nom, ce qui attend (« Pectoraux · 1 É + 3 × 8 · 80 kg »). Lecture seule : la ligne
 * ouvre la page de l'exercice, la flèche le dit.
 */
export function CarteExerciceRoutine({
  exercice,
  onOuvrir,
}: {
  exercice: Exercice;
  onOuvrir: () => void;
}) {
  const resume = resumeSeries(
    exercice.series.map((s) => ({ type: s.type, reps: s.repsCible, kg: s.chargeCibleKg })),
    SYSTEME_UNITES,
  );
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={`${exercice.nom}, ${resume}`}
      accessibilityHint="Ouvre la page de l'exercice"
      className="min-h-18 flex-row items-center gap-4 py-2 active:opacity-60"
    >
      {exercice.image ? (
        // Fond blanc : les images du catalogue sont détourées sur blanc.
        <View className="size-14 overflow-hidden rounded-lg bg-white">
          <Image
            source={{ uri: exercice.image }}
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
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold text-base" numberOfLines={1}>
          {exercice.nom}
        </Text>
        <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
          {[exercice.musclePrincipal, resume].filter(Boolean).join(" · ")}
        </Text>
      </View>
      <Icon as={ChevronRight} className="mr-3 size-5 text-muted-foreground" />
    </Pressable>
  );
}
