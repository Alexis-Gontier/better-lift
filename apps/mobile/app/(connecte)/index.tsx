import {
  bornesPeriode,
  depuisPour,
  dureeRoutine,
  formaterCharge,
  formatJourCourt,
  ilYa,
  joursEcoules,
  LIBELLE_RECORD,
  type RoutineResume,
  recordsRecents,
  semaineEnCours,
} from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ChevronRight, Play, Settings, Trophy } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useDemarrer } from "@/lib/demarrer";
import { trierRoutines } from "@/lib/format-routines";
import { FUSEAU } from "@/lib/fuseau";
import { dessinIcone } from "@/lib/icones-routine";
import { useTirerPourRafraichir } from "@/lib/rafraichir";
import { optionsProgres, optionsRoutines } from "@/lib/requetes";
import { SYSTEME_UNITES } from "@/lib/unites";
import { cn } from "@/lib/utils";

const ROUTINES_RECENTES = 4;
const RECORDS_RECENTS = 3;

/**
 * L'Accueil fait le point, sans rien imposer : la semaine face à l'objectif, les routines
 * récentes pour repartir d'un appui, les derniers records. Les chiffres détaillés vivent
 * dans Progrès. La lecture est celle de Progrès sur trois mois : même clé, même cache.
 */
export default function Accueil() {
  const router = useRouter();
  const maintenant = new Date();
  const bornes = bornesPeriode("3m", maintenant, FUSEAU);
  const requete = useQuery(optionsProgres(depuisPour(bornes)));
  const routines = useQuery(optionsRoutines());
  const tirer = useTirerPourRafraichir(() => Promise.all([requete.refetch(), routines.refetch()]));

  const point = () => {
    if (requete.isPending && requete.fetchStatus === "paused") {
      return (
        <Text className="text-muted-foreground">
          Hors ligne : ta semaine apparaîtra au retour du réseau.
        </Text>
      );
    }
    if (requete.isPending) return <Chargement />;
    if (requete.isError && !requete.data) {
      return (
        <Erreur message="Ta semaine n'a pas pu se charger." onReessayer={() => requete.refetch()} />
      );
    }
    const { seances, objectifHebdo } = requete.data;
    const semaine = semaineEnCours(seances, maintenant, FUSEAU);
    return <Semaine faites={semaine.seances} objectif={objectifHebdo} />;
  };
  const records = requete.data
    ? recordsRecents(requete.data.seances, bornes, FUSEAU, RECORDS_RECENTS)
    : [];

  return (
    <Ecran className="flex-1 bg-background" edges={["top"]}>
      {/* À la Spotify : le logo à gauche, les réglages à droite. */}
      <View className="h-16 flex-row items-center justify-between pr-2 pl-4">
        <Logo taille={36} />
        <Button
          variant="ghost"
          size="icon"
          className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
          onPress={() => router.push("/reglages")}
          accessibilityLabel="Réglages"
        >
          <Icon as={Settings} className="size-6 text-foreground" />
        </Button>
      </View>
      <ScrollView
        contentContainerClassName="gap-8 px-4 pt-2 pb-12"
        refreshControl={
          <RefreshControl refreshing={tirer.refreshing} onRefresh={tirer.onRefresh} />
        }
      >
        {point()}
        <Recentes routines={routines.data?.routines} />
        {records.length > 0 ? <Records records={records} /> : null}
      </ScrollView>
    </Ecran>
  );
}

function Section({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <Text className="font-bold text-xl" accessibilityRole="header">
        {titre}
      </Text>
      {children}
    </View>
  );
}

/**
 * La semaine en une ligne et un filet découpé en autant de segments que l'objectif : la
 * réponse se lit d'un coup d'œil, le détail des jours vit dans Progrès.
 */
function Semaine({ faites, objectif }: { faites: number; objectif: number | null }) {
  const atteint = objectif !== null && faites >= objectif;
  const titre = objectif
    ? `${faites} séance${faites > 1 ? "s" : ""} sur ${objectif} cette semaine`
    : `${faites} séance${faites > 1 ? "s" : ""} cette semaine`;
  return (
    <View className="gap-2.5" accessible accessibilityLabel={titre}>
      <View className="flex-row items-baseline justify-between">
        <Text className="font-semibold text-base tabular-nums">{titre}</Text>
        {atteint ? <Text className="font-semibold text-sm">Objectif atteint</Text> : null}
      </View>
      {objectif ? (
        <View className="flex-row gap-1.5">
          {Array.from({ length: objectif }, (_, i) => (
            <View
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                i < faites ? "bg-foreground" : "bg-secondary",
              )}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const metaRoutine = (r: RoutineResume) =>
  [
    ilYa(r.derniereSeance ? joursEcoules(r.derniereSeance, FUSEAU) : null),
    `${r.nbExercices} exercice${r.nbExercices > 1 ? "s" : ""}`,
    dureeRoutine(r.dureeEstimeeSec),
  ].join(" · ");

/**
 * Les routines récentes : la ligne ouvre la routine, le rond la lance tout de suite.
 * « Séance vide » vit dans l'onglet Routines : ici, on repart d'une routine.
 */
function Recentes({ routines }: { routines: RoutineResume[] | undefined }) {
  const router = useRouter();
  const { routine: lancer, ouverture } = useDemarrer();
  const recentes = routines ? trierRoutines(routines, "recentes").slice(0, ROUTINES_RECENTES) : [];
  const ouvrir = (id: string) => router.push(`/routine/${id}`);
  if (routines && recentes.length === 0) {
    return (
      <Section titre="Récentes">
        <Vide titre="Pas encore de routine." message="Crée-la dans l'onglet Routines." />
      </Section>
    );
  }
  return (
    <Section titre="Récentes">
      <View>
        {recentes.map((r) => (
          <Pressable
            key={r.id}
            onPress={() => ouvrir(r.id)}
            accessibilityRole="button"
            accessibilityHint="Ouvre la routine"
            className="min-h-16 flex-row items-center gap-4 py-2 active:opacity-60"
          >
            <View className="size-12 items-center justify-center rounded-lg bg-secondary">
              <Icon as={dessinIcone(r.icone)} className="size-5 text-foreground" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-base" numberOfLines={1}>
                {r.nom}
              </Text>
              <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
                {metaRoutine(r)}
              </Text>
            </View>
            <Pressable
              onPress={() => void lancer(r.id)}
              disabled={!!ouverture}
              accessibilityRole="button"
              accessibilityLabel={`Commencer ${r.nom}`}
              className="size-12 items-center justify-center rounded-full border border-border active:opacity-60"
            >
              <Icon as={Play} className="ml-0.5 size-5 text-foreground" />
            </Pressable>
          </Pressable>
        ))}
      </View>
    </Section>
  );
}

/** Les derniers records battus, le plus récent d'abord ; chacun ouvre son exercice. */
function Records({ records }: { records: ReturnType<typeof recordsRecents> }) {
  const router = useRouter();
  return (
    <Section titre="Derniers records">
      <View>
        {records.map((r, i) => (
          <Pressable
            key={`${r.seanceId}-${r.slug}-${i}`}
            onPress={() => router.push({ pathname: "/exercice/[slug]", params: { slug: r.slug } })}
            accessibilityRole="button"
            accessibilityLabel={`Record : ${r.nom}, ${r.types.map((t) => LIBELLE_RECORD[t]).join(", ")}`}
            accessibilityHint="Ouvre la page de l'exercice"
            className="min-h-16 flex-row items-center gap-4 py-2 active:opacity-60"
          >
            <View className="size-12 items-center justify-center rounded-full bg-record-surface">
              <Icon as={Trophy} className="size-5 text-record" />
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-semibold text-base" numberOfLines={1}>
                {r.nom}
              </Text>
              <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
                {[
                  r.chargeKg === null
                    ? r.reps === null
                      ? null
                      : `${r.reps} rép.`
                    : `${formaterCharge(r.chargeKg, SYSTEME_UNITES)} × ${r.reps ?? "—"}`,
                  formatJourCourt(r.date, FUSEAU),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            <Icon as={ChevronRight} className="size-5 text-muted-foreground" />
          </Pressable>
        ))}
      </View>
    </Section>
  );
}
