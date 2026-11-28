import { bilanSeance, prochaineSerie, reposRestant, secondesEcoulees } from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Dumbbell, Timer } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { optionsExercice } from "@/lib/requetes";
import { useSeance } from "@/lib/seance";
import { formaterDuree, useMaintenant } from "@/lib/temps";
import { cn } from "@/lib/utils";

/**
 * La séance en cours, au-dessus des onglets, comme le mini-lecteur de Spotify : la
 * vignette et le nom de l'exercice en cours (le morceau), la séance et ses séries (l'artiste),
 * le temps à droite, la progression en filet. Un appui la rouvre. Rien n'y détruit : on
 * abandonne depuis la séance, pas d'un doigt qui frôle la barre.
 *
 * Le temps se déduit d'heures stockées, jamais d'un compteur (§ 8) : le repos s'il tourne,
 * le chrono sinon.
 */
export function BandeauSeance() {
  const { seance } = useSeance();
  return seance ? <Contenu /> : null;
}

// À part : l'horloge ne tourne que lorsqu'une séance est en cours.
function Contenu() {
  const router = useRouter();
  const { seance } = useSeance();
  const maintenant = useMaintenant();
  const p = seance ? prochaineSerie(seance) : null;
  const exercice = p ? seance?.exercices[p.iE] : undefined;
  // En cache à vie : la vignette d'un exercice déjà vu s'affiche hors ligne.
  const fiche = useQuery({ ...optionsExercice(exercice?.slug ?? ""), enabled: !!exercice });
  if (!seance) return null;

  const repos = reposRestant(seance, maintenant);
  const enRepos = repos !== null && repos > 0;
  const temps = enRepos ? repos : secondesEcoulees(seance.debut, maintenant);
  const total = seance.exercices.reduce((n, e) => n + e.series.length, 0);
  const faites = bilanSeance(seance).seriesFaites;
  const series = `${faites}/${total} séries`;
  const image = fiche.data?.gif ?? null;

  return (
    <View className="mx-2 mb-2 overflow-hidden rounded-xl bg-secondary">
      <Pressable
        onPress={() => router.push("/seance")}
        accessibilityRole="button"
        accessibilityLabel={`Reprendre la séance ${seance.nom}, ${exercice?.nom ?? series}, ${
          enRepos ? "repos " : ""
        }${formaterDuree(temps)}`}
        className="min-h-16 flex-row items-center gap-3 px-2 py-2 active:opacity-70"
      >
        {image ? (
          // Fond blanc : les images du catalogue sont dessinées sur blanc ; figée, elle ne
          // distrait pas.
          <View className="size-12 overflow-hidden rounded-md bg-white">
            <Image
              source={{ uri: image }}
              style={{ width: 48, height: 48 }}
              contentFit="cover"
              cachePolicy="disk"
              autoplay={false}
            />
          </View>
        ) : (
          <View className="size-12 items-center justify-center rounded-md bg-muted">
            <Icon as={Dumbbell} className="size-5 text-muted-foreground" />
          </View>
        )}
        <View className="flex-1 gap-0.5">
          <Text className="font-bold" numberOfLines={1}>
            {exercice?.nom ?? seance.nom}
          </Text>
          <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
            {exercice ? `${seance.nom} · ${series}` : series}
          </Text>
        </View>
        {/* Le repos en couleur : c'est lui qu'on guette entre deux séries. */}
        <View className="flex-row items-center gap-1.5 pr-2">
          {enRepos ? <Icon as={Timer} className="size-4 text-primary" /> : null}
          <Text
            className={cn("font-semibold text-base tabular-nums", enRepos && "text-primary")}
            numberOfLines={1}
          >
            {formaterDuree(temps)}
          </Text>
        </View>
      </Pressable>
      {/* Le filet de progression, au ras du bas comme celui de Spotify. */}
      <View className="mx-2 mb-1 h-0.5 overflow-hidden rounded-full bg-border">
        <View
          className="h-0.5 rounded-full bg-foreground"
          style={{ width: `${total ? (faites / total) * 100 : 0}%` }}
        />
      </View>
    </View>
  );
}
