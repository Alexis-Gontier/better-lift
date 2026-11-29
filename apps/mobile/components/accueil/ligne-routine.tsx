import { dureeRoutine, ilYa, joursEcoules, type RoutineResume } from "@better-lift/shared";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { FUSEAU } from "@/lib/fuseau";
import { dessinIcone } from "@/lib/icones-routine";

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

type Props = { routine: RoutineResume; onOuvrir: () => void };

/**
 * Une routine en ligne, comme une playlist de Spotify : sa tuile, son nom et ses
 * repères. L'appui ouvre la page de la routine, d'où elle se lance.
 */
export function LigneRoutine({ routine, onOuvrir }: Props) {
  const derniere = routine.derniereSeance ? joursEcoules(routine.derniereSeance, FUSEAU) : null;
  const meta = [
    pluriel(routine.nbExercices, "exercice"),
    dureeRoutine(routine.dureeEstimeeSec),
    ilYa(derniere),
  ];
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityHint="Ouvre la routine"
      className="min-h-18 flex-row items-center gap-4 rounded-xl py-2 pr-2 pl-1 active:opacity-60"
    >
      <View className="size-14 items-center justify-center rounded-xl bg-secondary">
        <Icon as={dessinIcone(routine.icone)} className="size-7 text-foreground" />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-bold text-base" numberOfLines={1}>
          {routine.nom}
        </Text>
        <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
          {meta.join(" · ")}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * Une routine en tuile, pour la grille de trois : la tuile carrée, le nom dessous,
 * puis le seul nombre d'exercices.
 */
export function TuileRoutine({ routine, onOuvrir }: Props) {
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={routine.nom}
      accessibilityHint="Ouvre la routine"
      className="gap-2 rounded-xl p-1 active:opacity-60"
    >
      <View className="aspect-square w-full items-center justify-center rounded-xl bg-secondary">
        <Icon as={dessinIcone(routine.icone)} className="size-10 text-foreground" />
      </View>
      <View className="gap-0.5 px-0.5">
        <Text className="font-bold text-sm" numberOfLines={1}>
          {routine.nom}
        </Text>
        <Text className="text-muted-foreground text-xs" numberOfLines={1}>
          {pluriel(routine.nbExercices, "exercice")}
        </Text>
      </View>
    </Pressable>
  );
}

/**
 * Une routine récente, en carte basse comme les raccourcis du haut de Spotify : la tuile
 * collée à gauche, le nom et le jour de la dernière fois. Deux par rangée.
 */
export function CarteRecente({ routine, onOuvrir }: Props) {
  const derniere = routine.derniereSeance ? joursEcoules(routine.derniereSeance, FUSEAU) : null;
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityLabel={`${routine.nom}, ${ilYa(derniere)}`}
      accessibilityHint="Ouvre la routine"
      className="h-16 flex-row items-center overflow-hidden rounded-lg bg-secondary active:opacity-60"
    >
      <View className="h-16 w-14 items-center justify-center bg-muted">
        <Icon as={dessinIcone(routine.icone)} className="size-6 text-foreground" />
      </View>
      {/* Une fente du fond de page entre la tuile et le texte : leurs fonds sont trop proches. */}
      <View className="h-full bg-background" style={{ width: 2 }} />
      <View className="flex-1 gap-0.5 pr-2 pl-3">
        <Text className="font-bold text-sm" numberOfLines={1} maxFontSizeMultiplier={1.3}>
          {routine.nom}
        </Text>
        <Text
          className="text-muted-foreground text-xs"
          numberOfLines={1}
          maxFontSizeMultiplier={1.3}
        >
          {ilYa(derniere)}
        </Text>
      </View>
    </Pressable>
  );
}
