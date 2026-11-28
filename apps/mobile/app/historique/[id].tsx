import {
  formaterCharge,
  formatHeure,
  formatJourSemaine,
  groupeDe,
  LIBELLE_RECORD,
  type SeanceDetail,
} from "@better-lift/shared";
import { onlineManager, useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  EllipsisVertical,
  ListChecks,
  Trash2,
  Trophy,
} from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { CarteMuscles } from "@/components/routine/carte-muscles";
import { etiquettes } from "@/components/seance/carte-exercice";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { FeuilleBasse } from "@/components/ui/feuille-basse";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useConfirmer, useFeuille, useInformer } from "@/lib/confirmation";
import { FUSEAU } from "@/lib/fuseau";
import { optionsSeance, useSupprimerSeance } from "@/lib/requetes";
import { libelleMinutes } from "@/lib/temps";
import { SYSTEME_UNITES } from "@/lib/unites";
import { cn } from "@/lib/utils";

const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const BOUTON_ROND =
  "size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent";
const charge = (kg: number | null) => (kg === null ? "—" : formaterCharge(kg, SYSTEME_UNITES));

/**
 * Une séance passée, en lecture, comme celle de Strava : les muscles travaillés en tête, le
 * nom et la note, quatre chiffres, puis les exercices en liste ; un exercice ouvre ses séries
 * en feuille, face à la dernière fois. Le menu ⋮ mène à la routine d'origine ou supprime la
 * séance ; elle ne se corrige pas.
 */
export default function PageSeancePassee() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const requete = useQuery(optionsSeance(id));
  const supprimer = useSupprimerSeance();
  const ouvrirFeuille = useFeuille();
  const confirmer = useConfirmer();
  const informer = useInformer();
  const seance = requete.data;
  // L'exercice dont les séries sont ouvertes en feuille, par position.
  const [ouvert, setOuvert] = useState<number | null>(null);
  // Les muscles des exercices faits, comme l'en-tête de la séance.
  const faits = seance?.exercices.filter((e) => e.series.some((s) => s.faite)) ?? [];

  const demanderSuppression = (s: SeanceDetail) => {
    // Hors ligne, l'appel se mettrait en pause sans rien dire : on le dit tout de suite.
    if (!onlineManager.isOnline()) {
      informer("Hors ligne", "Supprimer une séance demande le réseau.");
      return;
    }
    confirmer({
      titre: "Supprimer cette séance ?",
      message: `${s.nom}, ${formatJourSemaine(s.debut, FUSEAU, true)}. Ses séries et les records qu'elle portait disparaîtront.`,
      action: "Supprimer la séance",
      icone: Trash2,
      annuler: "Garder",
      onConfirmer: () =>
        supprimer.mutate(id, {
          onSuccess: () => router.back(),
          onError: (e) => informer("Suppression impossible", e.message),
        }),
    });
  };

  const menu = (s: SeanceDetail) =>
    ouvrirFeuille({
      titre: s.nom,
      options: [
        ...(s.routineId
          ? [
              {
                libelle: "Voir la routine",
                icone: ListChecks,
                onPress: () => router.push(`/routine/${s.routineId}`),
              },
            ]
          : []),
        {
          libelle: "Supprimer",
          icone: Trash2,
          danger: true,
          onPress: () => demanderSuppression(s),
        },
      ],
    });

  const entete = (
    <View className="h-14 flex-row items-center px-2">
      <Button
        variant="ghost"
        size="icon"
        className={BOUTON_ROND}
        onPress={() => router.back()}
        accessibilityLabel="Retour"
      >
        <Icon as={ChevronLeft} className="size-6 text-foreground" />
      </Button>
      <View className="flex-1" />
      {seance ? (
        <Button
          variant="ghost"
          size="icon"
          className={BOUTON_ROND}
          onPress={() => menu(seance)}
          disabled={supprimer.isPending}
          accessibilityLabel="Actions de la séance"
        >
          <Icon as={EllipsisVertical} className="size-6 text-foreground" />
        </Button>
      ) : null}
    </View>
  );

  const corps = () => {
    if (requete.isPending && requete.fetchStatus === "paused") {
      return <Vide titre="Hors ligne" message="La séance apparaîtra au retour du réseau." />;
    }
    if (requete.isPending) return <Chargement forme="seance" />;
    if (requete.isError && seance === undefined) {
      return (
        <Erreur message="La séance n'a pas pu se charger." onReessayer={() => requete.refetch()} />
      );
    }
    if (!seance) {
      return <Vide titre="Cette séance n'existe plus" message="Elle a peut-être été supprimée." />;
    }

    const exercices = seance.exercices;
    const reps = exercices.reduce(
      (n, e) => n + e.series.reduce((m, x) => m + (x.faite ? (x.reps ?? 0) : 0), 0),
      0,
    );
    return (
      <ScrollView contentContainerClassName="gap-8 px-4 pb-8">
        {/* Les muscles en tête : c'est l'image de la séance, comme la carte d'une course. */}
        {faits.length > 0 ? <CarteMuscles exercices={faits} nu /> : null}

        <View className="gap-1">
          <Text className="text-muted-foreground text-sm">
            {majuscule(formatJourSemaine(seance.debut, FUSEAU, true))} à{" "}
            {formatHeure(seance.debut, FUSEAU)}
          </Text>
          <Text className="font-bold text-3xl tracking-tight" accessibilityRole="header">
            {seance.nom}
          </Text>
          {seance.note ? <Text className="text-base">{seance.note}</Text> : null}
        </View>

        <View className="flex-row flex-wrap gap-y-5">
          <Chiffre libelle="Durée" valeur={libelleMinutes(seance.debut, seance.fin)} />
          <Chiffre
            libelle="Volume"
            valeur={formaterCharge(Math.round(seance.volumeKg), SYSTEME_UNITES)}
          />
          <Chiffre libelle="Séries" valeur={String(seance.seriesFaites)} />
          <Chiffre libelle="Répétitions" valeur={String(reps)} />
        </View>
        {seance.nbRecords > 0 ? (
          <View className="flex-row items-center gap-2">
            <Icon as={Trophy} className="size-5 text-record" />
            <Text className="font-semibold">
              {seance.nbRecords > 1 ? `${seance.nbRecords} records battus` : "1 record battu"}
            </Text>
          </View>
        ) : null}

        <View>
          <View className="min-h-12 justify-center">
            <Text className="font-bold text-xl" accessibilityRole="header">
              Exercices
            </Text>
          </View>
          {exercices.length === 0 ? (
            <Text className="text-muted-foreground">Aucun exercice.</Text>
          ) : null}
          {exercices.map((e, i) => (
            <LigneExercice
              key={`${e.slug}-${i}`}
              exercice={e}
              lettre={groupeDe(exercices, i)?.lettre ?? null}
              onOuvrir={() => setOuvert(i)}
            />
          ))}
        </View>
      </ScrollView>
    );
  };

  const choisi = ouvert === null ? undefined : seance?.exercices[ouvert];
  return (
    <Ecran className="flex-1 bg-background" edges={["top", "bottom"]}>
      {entete}
      {corps()}
      <FeuilleBasse visible={!!choisi} onFermer={() => setOuvert(null)}>
        {choisi ? (
          <SeriesExercice
            exercice={choisi}
            onVoir={() => {
              setOuvert(null);
              router.push({ pathname: "/exercice/[slug]", params: { slug: choisi.slug } });
            }}
          />
        ) : null}
      </FeuilleBasse>
    </Ecran>
  );
}

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View className="w-1/2 items-center gap-0.5">
      <Text className="text-muted-foreground text-sm" numberOfLines={1}>
        {libelle}
      </Text>
      <Text className="font-bold text-2xl tabular-nums" numberOfLines={1}>
        {valeur}
      </Text>
    </View>
  );
}

// Les colonnes du web : étiquette, Précédent, Charge, Répétitions, puis le record ou
// « Non faite » dans une largeur fixe — chaque ligne est sa propre rangée, une colonne
// élargie par un trophée décalerait les autres.
const COL_SERIE = "w-10";
const COL_FIN = "w-16 items-end";

type ExerciceSeance = SeanceDetail["exercices"][number];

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

/** « 3 séries · 24 rép. » : ce qui a été fait ; les séries non faites ne comptent pas. */
function bilan(exercice: ExerciceSeance) {
  const faites = exercice.series.filter((x) => x.faite);
  if (faites.length === 0) return "Non fait";
  const reps = faites.reduce((n, x) => n + (x.reps ?? 0), 0);
  return `${faites.length} série${faites.length > 1 ? "s" : ""} · ${reps} rép.`;
}

/** Un exercice de la séance, en une ligne : vignette, nom, bilan ; il ouvre ses séries. */
function LigneExercice({
  exercice,
  lettre,
  onOuvrir,
}: {
  exercice: ExerciceSeance;
  lettre: string | null;
  onOuvrir: () => void;
}) {
  const records = exercice.series.filter((x) => x.records.length > 0).length;
  const sousTitre = [bilan(exercice), lettre && `Superset ${lettre}`].filter(Boolean).join(" · ");
  return (
    <Pressable
      onPress={onOuvrir}
      accessibilityRole="button"
      accessibilityHint="Montre ses séries"
      className="min-h-20 flex-row items-center gap-4 py-2 active:opacity-60"
    >
      <Vignette image={exercice.image} />
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold text-base" numberOfLines={2}>
          {exercice.nom}
        </Text>
        <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
          {sousTitre}
        </Text>
      </View>
      {records > 0 ? (
        <View
          accessible
          accessibilityLabel={records > 1 ? `${records} records` : "Record"}
          className="flex-row items-center gap-1"
        >
          <Icon as={Trophy} className="size-4 text-record" />
          {records > 1 ? (
            <Text className="font-semibold text-record text-sm">{records}</Text>
          ) : null}
        </View>
      ) : null}
      <Icon as={ChevronRight} className="size-5 text-muted-foreground" />
    </Pressable>
  );
}

/**
 * Les séries d'un exercice, en feuille : face à sa dernière occurrence antérieure, position
 * par position. Une série non faite reste, en retrait. Puis sa note et sa page.
 */
function SeriesExercice({ exercice, onVoir }: { exercice: ExerciceSeance; onVoir: () => void }) {
  const libelles = etiquettes(exercice.series);
  return (
    <View className="gap-4 px-2 pb-2">
      <View className="flex-row items-center gap-4">
        <Vignette image={exercice.image} />
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold text-lg" accessibilityRole="header" numberOfLines={2}>
            {exercice.nom}
          </Text>
          <Text className="text-muted-foreground text-sm tabular-nums">{bilan(exercice)}</Text>
        </View>
      </View>
      <View className="gap-1">
        <View className="flex-row items-center gap-2">
          <Text className={cn(COL_SERIE, "text-muted-foreground text-xs")}>Série</Text>
          <Text className="flex-1 text-muted-foreground text-xs">Précédent</Text>
          <Text className="flex-1 text-muted-foreground text-xs">Charge</Text>
          <Text className="flex-1 text-muted-foreground text-xs">Répétitions</Text>
          <View className={COL_FIN} />
        </View>
        {exercice.series.map((s, i) => {
          const avant = exercice.precedentes[i];
          return (
            // Clé par position : l'ordre des séries est celui de la séance.
            <View
              key={i}
              className={cn("min-h-10 flex-row items-center gap-2", !s.faite && "opacity-50")}
            >
              <Text className={cn(COL_SERIE, "font-medium tabular-nums")}>{libelles[i]}</Text>
              <Text className="flex-1 text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
                {avant ? `${charge(avant.chargeKg)} × ${avant.reps ?? "—"}` : "—"}
              </Text>
              <Text className="flex-1 text-sm tabular-nums" numberOfLines={1}>
                {charge(s.chargeKg)}
              </Text>
              <Text className="flex-1 text-sm tabular-nums" numberOfLines={1}>
                {s.reps === null ? "—" : `${s.reps} rép.`}
              </Text>
              <View className={COL_FIN}>
                {s.records.length > 0 ? (
                  <View
                    accessible
                    accessibilityLabel={`Record : ${s.records.map((r) => LIBELLE_RECORD[r]).join(", ")}`}
                  >
                    <Icon as={Trophy} className="size-4 text-record" />
                  </View>
                ) : !s.faite ? (
                  <Text className="text-muted-foreground text-xs">Non faite</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
      {exercice.note ? <Text className="text-muted-foreground">{exercice.note}</Text> : null}
      <Button variant="secondary" className="h-12 rounded-full" onPress={onVoir}>
        <Text className="font-semibold">Voir l'exercice</Text>
      </Button>
    </View>
  );
}
