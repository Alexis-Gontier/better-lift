import { formaterCharge, type RoutineDetail, resumeSeries } from "@better-lift/shared";
import { Image } from "expo-image";
import { ChevronRight, Dumbbell } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { etiquettes } from "@/components/seance/carte-exercice";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { libelleRepos } from "@/lib/temps";
import { SYSTEME_UNITES } from "@/lib/unites";

type Exercice = RoutineDetail["exercices"][number];

function Vignette({ image }: { image: string | null }) {
  return image ? (
    // Fond blanc : les images du catalogue sont détourées sur blanc.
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
  );
}

const resumeDe = (exercice: Exercice) =>
  resumeSeries(
    exercice.series.map((s) => ({ type: s.type, reps: s.repsCible, kg: s.chargeCibleKg })),
    SYSTEME_UNITES,
  );

/**
 * Un exercice de la page d'une routine, en ligne : la vignette, le nom, ce qui attend
 * (« Pectoraux · 1 É + 3 × 8 · 80 kg »). La ligne ouvre ses séries en feuille.
 */
export function CarteExerciceRoutine({
  exercice,
  onOuvrir,
}: {
  exercice: Exercice;
  onOuvrir: () => void;
}) {
  const resume = resumeDe(exercice);
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={`${exercice.nom}, ${resume}`}
      accessibilityHint="Montre ses séries"
      className="min-h-18 flex-row items-center gap-4 py-2 active:opacity-60"
    >
      <Vignette image={exercice.image} />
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

/**
 * Les séries prévues d'un exercice, en feuille : la cible de chacune, puis son repos et sa
 * page.
 */
export function SeriesRoutine({ exercice, onVoir }: { exercice: Exercice; onVoir: () => void }) {
  const libelles = etiquettes(exercice.series);
  return (
    <View className="gap-4 px-2 pb-2">
      <View className="flex-row items-center gap-4">
        <Vignette image={exercice.image} />
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold text-lg" accessibilityRole="header" numberOfLines={2}>
            {exercice.nom}
          </Text>
          <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
            {resumeDe(exercice)}
          </Text>
        </View>
      </View>
      <View className="gap-1">
        <View className="flex-row items-center gap-2">
          <Text className="w-12 text-muted-foreground text-xs">Série</Text>
          <Text className="flex-1 text-muted-foreground text-xs">Répétitions</Text>
          <Text className="flex-1 text-muted-foreground text-xs">Charge</Text>
        </View>
        {exercice.series.map((s, i) => (
          // Clé par position : l'ordre des séries est celui de la routine.
          <View key={i} className="min-h-10 flex-row items-center gap-2">
            <Text className="w-12 font-medium tabular-nums">{libelles[i]}</Text>
            <Text className="flex-1 text-sm tabular-nums">
              {s.repsCible === null ? "—" : `${s.repsCible} rép.`}
            </Text>
            <Text className="flex-1 text-sm tabular-nums">
              {s.chargeCibleKg === null ? "—" : formaterCharge(s.chargeCibleKg, SYSTEME_UNITES)}
            </Text>
          </View>
        ))}
      </View>
      <Text className="text-muted-foreground">
        {exercice.reposSec === null
          ? "Repos par défaut"
          : exercice.reposSec === 0
            ? "Sans repos"
            : `Repos : ${libelleRepos(exercice.reposSec)}`}
      </Text>
      <Button variant="secondary" className="h-12 rounded-full" onPress={onVoir}>
        <Text className="font-semibold">Voir l'exercice</Text>
      </Button>
    </View>
  );
}
