import {
  bornesPeriode,
  calendrierMois,
  cleJour,
  depuisPour,
  type ExerciceFait,
  type FaitSeance,
  formaterCharge,
  formatJourCourt,
  formatMois,
  tendance,
} from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { ChevronLeft, ChevronRight, Dumbbell } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { TitreOnglet } from "@/components/ui/titre-onglet";
import { FUSEAU } from "@/lib/fuseau";
import { useTirerPourRafraichir } from "@/lib/rafraichir";
import { optionsExercicesFaits, optionsProgres } from "@/lib/requetes";
import { libelleDuree } from "@/lib/temps";
import { SYSTEME_UNITES } from "@/lib/unites";
import { cn } from "@/lib/utils";

const kg = (v: number) => formaterCharge(v, SYSTEME_UNITES);
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
// Au-delà, « Tout afficher » : la liste repousserait le reste loin sous le pli.
const RECORDS_VISIBLES = 5;

/**
 * L'onglet Progrès, comme celui de Strava : les treize dernières semaines en barres (un appui
 * montre les chiffres d'une semaine), le calendrier du mois avec ses jours d'entraînement
 * (un jour ouvre sa séance), puis le record de chaque exercice. Tout se dérive à la lecture,
 * dans le fuseau du téléphone.
 */
export default function Progres() {
  // Les bornes se calculent au rendu : le jour change, la clé de lecture aussi. La lecture
  // couvre aussi la période précédente : le calendrier remonte jusque-là.
  const bornes = bornesPeriode("3m", new Date(), FUSEAU);
  const requete = useQuery(optionsProgres(depuisPour(bornes)));
  const tirer = useTirerPourRafraichir(() => requete.refetch());

  const corps = () => {
    if (requete.isPending && requete.fetchStatus === "paused") {
      return <Vide titre="Hors ligne" message="Tes progrès apparaîtront au retour du réseau." />;
    }
    if (requete.isPending) return <Chargement />;
    if (requete.isError && !requete.data) {
      return (
        <Erreur
          message="Les progrès n'ont pas pu se charger."
          onReessayer={() => requete.refetch()}
        />
      );
    }
    const { seances, total, objectifHebdo } = requete.data;
    if (total === 0) {
      return (
        <Vide
          titre="Pas encore de séance"
          message="Tes semaines, ton calendrier et tes records apparaîtront ici."
        />
      );
    }
    return (
      <ScrollView
        contentContainerClassName="gap-10 px-4 pb-8"
        refreshControl={
          <RefreshControl refreshing={tirer.refreshing} onRefresh={tirer.onRefresh} />
        }
      >
        <Semaines points={tendance(seances, bornes, FUSEAU)} objectif={objectifHebdo} />
        <Calendrier seances={seances} premierMois={bornes.precedente.slice(0, 7)} />
        <Records />
      </ScrollView>
    );
  };

  return (
    <Ecran className="flex-1 bg-background" edges={["top"]}>
      <TitreOnglet titre="Progrès" />
      {corps()}
    </Ecran>
  );
}

/** Une section : un titre en gras, une action à droite au besoin, sans cadre. */
function Section({
  titre,
  action,
  children,
}: {
  titre: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <View className="gap-4">
      <View className="min-h-12 flex-row items-center justify-between">
        <Text className="font-bold text-xl" accessibilityRole="header">
          {titre}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View className="flex-1 gap-0.5">
      <Text className="text-muted-foreground text-sm" numberOfLines={1}>
        {libelle}
      </Text>
      <Text className="font-bold text-2xl tabular-nums" numberOfLines={1}>
        {valeur}
      </Text>
    </View>
  );
}

const HAUTEUR_BARRES = 120;

/**
 * Les semaines en barres dessinées par des vues : pas de bibliothèque de graphiques pour
 * treize colonnes. La semaine choisie en plein, ses chiffres au-dessus ; l'objectif en filet
 * pointillé.
 */
function Semaines({
  points,
  objectif,
}: {
  points: ReturnType<typeof tendance>;
  objectif: number | null;
}) {
  const [choisie, setChoisie] = useState(points.length - 1);
  const point = points[choisie] ?? points.at(-1);
  const max = Math.max(1, objectif ?? 0, ...points.map((p) => p.seances));
  const jourCourt = (debut: string) => formatJourCourt(`${debut}T12:00:00.000Z`, "UTC");
  const enCours = choisie === points.length - 1;
  return (
    <Section titre="Semaines">
      {point ? (
        <View className="gap-3">
          <Text className="text-muted-foreground">
            {enCours ? "Cette semaine" : `Semaine du ${jourCourt(point.debut)}`}
          </Text>
          <View className="flex-row gap-4">
            <Chiffre libelle="Séances" valeur={String(point.seances)} />
            <Chiffre libelle="Durée" valeur={libelleDuree(point.dureeSec)} />
            <Chiffre libelle="Volume" valeur={kg(point.volumeKg)} />
          </View>
        </View>
      ) : null}
      <View className="gap-2">
        <View className="flex-row items-end" style={{ height: HAUTEUR_BARRES }}>
          {objectif ? (
            <View
              className="absolute right-0 left-0 border-muted-foreground border-t border-dashed"
              style={{ bottom: (objectif / max) * HAUTEUR_BARRES }}
            />
          ) : null}
          {points.map((p, i) => (
            <Pressable
              key={p.debut}
              onPress={() => setChoisie(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: i === choisie }}
              accessibilityLabel={`Semaine du ${jourCourt(p.debut)} : ${pluriel(p.seances, "séance")}`}
              className="flex-1 justify-end px-0.5"
              style={{ height: HAUTEUR_BARRES }}
            >
              <View
                className={cn(
                  "rounded-sm",
                  i === choisie ? "bg-foreground" : "bg-muted-foreground opacity-50",
                )}
                // Une semaine sans séance garde un trait : la colonne vide se voit.
                style={{ height: Math.max(3, (p.seances / max) * HAUTEUR_BARRES) }}
              />
            </Pressable>
          ))}
        </View>
        <View className="flex-row justify-between">
          <Text className="text-muted-foreground text-xs">
            {points[0] ? jourCourt(points[0].debut) : ""}
          </Text>
          {objectif ? (
            <Text className="text-muted-foreground text-xs">Objectif : {objectif} par semaine</Text>
          ) : null}
          <Text className="text-muted-foreground text-xs">Cette sem.</Text>
        </View>
      </View>
    </Section>
  );
}

const JOURS = ["L", "M", "M", "J", "V", "S", "D"];
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const decalerMois = (mois: string, n: number) => {
  const [a, m] = mois.split("-").map(Number);
  const d = new Date(Date.UTC(a ?? 1970, (m ?? 1) - 1 + n, 1));
  return d.toISOString().slice(0, 7);
};

/**
 * Le mois en calendrier mural : un jour d'entraînement en pastille pleine, aujourd'hui
 * cerclé. Un jour entraîné ouvre sa dernière séance. Les flèches vont d'un mois à l'autre,
 * dans la limite de ce qui a été lu.
 */
function Calendrier({
  seances,
  premierMois,
}: {
  seances: readonly FaitSeance[];
  premierMois: string;
}) {
  const router = useRouter();
  const aujourdhui = cleJour(new Date().toISOString(), FUSEAU);
  const moisCourant = aujourdhui.slice(0, 7);
  const [mois, setMois] = useState(moisCourant);
  const semaines = calendrierMois(seances, mois, FUSEAU);
  const nb = semaines.flat().reduce((n, j) => n + (j?.seances.length ?? 0), 0);
  const fleche = (sens: -1 | 1, actif: boolean) => (
    <Button
      variant="ghost"
      size="icon"
      className="size-12"
      disabled={!actif}
      onPress={() => setMois((m) => decalerMois(m, sens))}
      accessibilityLabel={sens < 0 ? "Mois précédent" : "Mois suivant"}
    >
      <Icon
        as={sens < 0 ? ChevronLeft : ChevronRight}
        className={cn("size-5", actif ? "text-foreground" : "text-muted-foreground")}
      />
    </Button>
  );
  return (
    <Section
      titre={majuscule(formatMois(mois))}
      action={
        <View className="flex-row">
          {fleche(-1, mois > premierMois)}
          {fleche(1, mois < moisCourant)}
        </View>
      }
    >
      <View className="gap-1">
        <View className="flex-row">
          {JOURS.map((j, i) => (
            // Clé par position : deux « M » dans la semaine.
            <Text key={i} className="flex-1 text-center text-muted-foreground text-xs">
              {j}
            </Text>
          ))}
        </View>
        {semaines.map((semaine) => (
          <View key={semaine.find((j) => j)?.jour} className="flex-row">
            {semaine.map((j, i) => {
              if (!j) return <View key={`vide-${i}`} className="h-12 flex-1" />;
              const entraine = j.seances.length > 0;
              const numero = String(Number(j.jour.slice(8)));
              const premiere = j.seances[0];
              return (
                <View key={j.jour} className="h-12 flex-1 items-center justify-center">
                  <Pressable
                    disabled={!premiere}
                    onPress={() => premiere && router.push(`/historique/${premiere}`)}
                    accessibilityRole={entraine ? "button" : undefined}
                    accessibilityLabel={
                      entraine ? `${numero}, ${pluriel(j.seances.length, "séance")}` : numero
                    }
                    className={cn(
                      "size-10 items-center justify-center rounded-full active:opacity-60",
                      entraine && "bg-foreground",
                      j.jour === aujourdhui && !entraine && "border border-foreground",
                    )}
                  >
                    <Text
                      className={cn(
                        "text-sm tabular-nums",
                        entraine ? "font-bold text-background" : "text-muted-foreground",
                        j.jour === aujourdhui && "font-bold text-foreground",
                        j.jour === aujourdhui && entraine && "text-background",
                      )}
                    >
                      {numero}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View className="flex-row items-center justify-between">
        <Text className="text-muted-foreground">
          {nb === 0 ? "Aucune séance ce mois-là" : `${pluriel(nb, "séance")} ce mois-là`}
        </Text>
        <Button
          variant="ghost"
          className="h-12 px-2 active:bg-transparent active:opacity-60 dark:active:bg-transparent"
          onPress={() => router.push("/historique")}
        >
          <Text className="text-muted-foreground">Tout l'historique</Text>
        </Button>
      </View>
    </Section>
  );
}

/** La meilleure charge d'un exercice, ou ses répétitions au poids du corps, et sa date. */
function meilleure(e: ExerciceFait) {
  const charge = e.records.find((r) => r.type === "CHARGE");
  if (charge) return { texte: `${kg(charge.valeur)} × ${charge.reps}`, date: charge.date };
  const reps = e.records.find((r) => r.type === "REPS");
  return reps ? { texte: `${reps.valeur} rép.`, date: reps.date } : null;
}

/** Le record de chaque exercice fait, le plus récent d'abord ; chacun ouvre sa page. */
function Records() {
  const router = useRouter();
  const requete = useQuery(optionsExercicesFaits());
  const [tout, setTout] = useState(false);
  if (requete.isPending || !requete.data) return null;
  const faits = requete.data
    .map((e) => ({ e, record: meilleure(e) }))
    .filter((x) => x.record !== null)
    .map((x) => ({ e: x.e, record: x.record as NonNullable<typeof x.record> }))
    .sort((a, b) => Date.parse(b.record.date) - Date.parse(a.record.date));
  if (faits.length === 0) return null;
  const visibles = tout ? faits : faits.slice(0, RECORDS_VISIBLES);
  return (
    <Section
      titre="Records"
      action={
        faits.length > RECORDS_VISIBLES ? (
          <Button
            variant="ghost"
            className="h-12 px-2 active:bg-transparent active:opacity-60 dark:active:bg-transparent"
            onPress={() => setTout((v) => !v)}
          >
            <Text className="text-muted-foreground">
              {tout ? "Réduire" : `Tout afficher (${faits.length})`}
            </Text>
          </Button>
        ) : undefined
      }
    >
      <View>
        {visibles.map(({ e, record }) => (
          <Pressable
            key={e.slug}
            onPress={() => router.push({ pathname: "/exercice/[slug]", params: { slug: e.slug } })}
            accessibilityRole="button"
            accessibilityLabel={`${e.nom}, record ${record.texte}`}
            accessibilityHint="Ouvre la page de l'exercice"
            className="min-h-18 flex-row items-center gap-4 py-2 active:opacity-60"
          >
            {e.image ? (
              // Fond blanc : les images du catalogue sont détourées sur blanc.
              <View className="size-14 overflow-hidden rounded-lg bg-white">
                <Image
                  source={{ uri: e.image }}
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
                {e.nom}
              </Text>
              <Text className="text-muted-foreground text-sm" numberOfLines={1}>
                {formatJourCourt(record.date, FUSEAU)}
              </Text>
            </View>
            <Text className="font-bold text-base tabular-nums" numberOfLines={1}>
              {record.texte}
            </Text>
          </Pressable>
        ))}
      </View>
    </Section>
  );
}
