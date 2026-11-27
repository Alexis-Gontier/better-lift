import {
  bornesPeriode,
  chiffresCles,
  depuisPour,
  type ExerciceFait,
  formaterCharge,
  formatJourCourt,
  formatMois,
  LIBELLE_PERIODE,
  PERIODES,
  type Periode,
  tendance,
} from "@better-lift/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { ChevronRight, Dumbbell } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { CarteSeance } from "@/components/historique/carte-seance";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { TitreOnglet } from "@/components/ui/titre-onglet";
import { FUSEAU } from "@/lib/fuseau";
import { useTirerPourRafraichir } from "@/lib/rafraichir";
import {
  optionsExercicesFaits,
  optionsProgres,
  optionsRoutines,
  optionsSeances,
} from "@/lib/requetes";
import { SYSTEME_UNITES } from "@/lib/unites";
import { cn } from "@/lib/utils";

const kg = (v: number) => formaterCharge(v, SYSTEME_UNITES);
// Au-delà, « Tout afficher » : la liste repoussait les séances loin sous le pli.
const EXERCICES_VISIBLES = 5;
const SEANCES_VISIBLES = 3;

/**
 * L'onglet Progrès : une période, ses trois chiffres face à la période précédente, les
 * séances par semaine (ou par mois sur un an) contre l'objectif, les exercices faits
 * récemment et leur meilleure charge, puis les dernières séances. Tout se dérive à la
 * lecture, dans le fuseau du téléphone.
 */
export default function Progres() {
  const [periode, setPeriode] = useState<Periode>("4s");
  // Les bornes se calculent au rendu : le jour change, la clé de lecture aussi.
  const bornes = bornesPeriode(periode, new Date(), FUSEAU);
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
          message="Tes chiffres, tes exercices et tes séances apparaîtront ici."
        />
      );
    }
    const chiffres = chiffresCles(seances, bornes, FUSEAU);
    const points = tendance(seances, bornes, FUSEAU);
    return (
      <ScrollView
        contentContainerClassName="gap-8 px-4 pb-8"
        refreshControl={
          <RefreshControl refreshing={tirer.refreshing} onRefresh={tirer.onRefresh} />
        }
      >
        <Chiffres chiffres={chiffres} />
        <Barres
          points={points}
          unite={bornes.unite}
          objectif={bornes.unite === "semaine" ? objectifHebdo : null}
        />
        <Exercices />
        <DernieresSeances />
      </ScrollView>
    );
  };

  return (
    <Ecran className="flex-1 bg-background" edges={["top"]}>
      <TitreOnglet titre="Progrès" />
      {/* La période, en pastilles comme les filtres de Spotify. */}
      <View className="flex-row gap-2 px-4 pb-4">
        {PERIODES.map((p) => {
          const choisie = p === periode;
          return (
            <Pressable
              key={p}
              onPress={() => setPeriode(p)}
              accessibilityRole="button"
              accessibilityState={{ selected: choisie }}
              className={cn(
                "h-9 justify-center rounded-full px-4 active:opacity-60",
                choisie ? "bg-foreground" : "bg-secondary",
              )}
            >
              <Text
                className={cn(
                  "font-semibold text-sm",
                  choisie ? "text-background" : "text-foreground",
                )}
              >
                {LIBELLE_PERIODE[p]}
              </Text>
            </Pressable>
          );
        })}
      </View>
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
    <View className="gap-3">
      <View className="min-h-8 flex-row items-center justify-between">
        <Text className="font-bold text-xl" accessibilityRole="header">
          {titre}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

/** « +2 », « −15 % », « = » : l'écart avec la période précédente, sans juger. */
function ecart(actuel: number, avant: number | undefined, enPourcent = false) {
  if (avant === undefined) return null;
  if (enPourcent) {
    if (avant === 0) return null;
    const p = Math.round(((actuel - avant) / avant) * 100);
    return p === 0 ? "=" : `${p > 0 ? "+" : "−"}${Math.abs(p)} %`;
  }
  const d = actuel - avant;
  return d === 0 ? "=" : `${d > 0 ? "+" : "−"}${Math.abs(d)}`;
}

function Chiffres({ chiffres }: { chiffres: ReturnType<typeof chiffresCles> }) {
  const { actuelle, precedente } = chiffres;
  const colonnes = [
    {
      libelle: "Séances",
      valeur: String(actuelle.seances),
      ecart: ecart(actuelle.seances, precedente?.seances),
    },
    {
      libelle: "Volume",
      valeur: kg(actuelle.volumeKg),
      ecart: ecart(actuelle.volumeKg, precedente?.volumeKg, true),
    },
    {
      libelle: "Records",
      valeur: String(actuelle.records),
      ecart: ecart(actuelle.records, precedente?.records),
      record: actuelle.records > 0,
    },
  ];
  return (
    <View className="gap-1">
      <View className="flex-row">
        {colonnes.map((c) => (
          <View key={c.libelle} className="flex-1 gap-0.5">
            <Text className="text-muted-foreground text-xs">{c.libelle}</Text>
            <Text
              className={cn("font-bold text-2xl tabular-nums", c.record && "text-record")}
              numberOfLines={1}
            >
              {c.valeur}
            </Text>
            <Text className="text-muted-foreground text-xs tabular-nums">{c.ecart ?? " "}</Text>
          </View>
        ))}
      </View>
      {precedente ? (
        <Text className="text-muted-foreground text-xs">
          Écarts : face à la période précédente.
        </Text>
      ) : null}
    </View>
  );
}

const HAUTEUR_BARRES = 128;

/**
 * Les séances par intervalle, en barres dessinées par des vues : pas de bibliothèque de
 * graphiques pour une douzaine de colonnes. L'intervalle en cours au bleu d'action,
 * l'objectif en filet pointillé.
 */
function Barres({
  points,
  unite,
  objectif,
}: {
  points: ReturnType<typeof tendance>;
  unite: "semaine" | "mois";
  objectif: number | null;
}) {
  const max = Math.max(1, objectif ?? 0, ...points.map((p) => p.seances));
  const libelle = (debut: string) =>
    unite === "mois"
      ? formatMois(debut.slice(0, 7)).split(" ")[0]
      : formatJourCourt(`${debut}T12:00:00.000Z`, "UTC");
  const premier = points[0];
  const dernier = points.at(-1);
  return (
    <Section titre={unite === "semaine" ? "Séances par semaine" : "Séances par mois"}>
      <View
        className="gap-2"
        accessible
        accessibilityLabel={points
          .map((p) => `${libelle(p.debut)} : ${p.seances} séance${p.seances > 1 ? "s" : ""}`)
          .join(", ")}
      >
        <View className="flex-row items-end gap-1.5" style={{ height: HAUTEUR_BARRES }}>
          {objectif ? (
            <View
              className="absolute right-0 left-0 border-muted-foreground border-t border-dashed"
              style={{ bottom: (objectif / max) * HAUTEUR_BARRES }}
            />
          ) : null}
          {points.map((p, i) => (
            <View key={p.debut} className="flex-1 justify-end" style={{ height: HAUTEUR_BARRES }}>
              <View
                className={cn(
                  "rounded-md",
                  i === points.length - 1 ? "bg-primary" : "bg-muted-foreground",
                )}
                // Une séance de zéro garde un trait : la colonne vide se voit.
                style={{ height: Math.max(3, (p.seances / max) * HAUTEUR_BARRES) }}
              />
            </View>
          ))}
        </View>
        <View className="flex-row justify-between">
          <Text className="text-muted-foreground text-xs">
            {premier ? libelle(premier.debut) : ""}
          </Text>
          {objectif ? (
            <Text className="text-muted-foreground text-xs">Objectif : {objectif} par semaine</Text>
          ) : null}
          <Text className="text-muted-foreground text-xs">
            {dernier ? (unite === "semaine" ? "Cette semaine" : "Ce mois-ci") : ""}
          </Text>
        </View>
      </View>
    </Section>
  );
}

/** La meilleure charge d'un exercice, ou ses répétitions au poids du corps. */
function meilleure(e: ExerciceFait) {
  const charge = e.records.find((r) => r.type === "CHARGE");
  if (charge) return `${kg(charge.valeur)} × ${charge.reps}`;
  const reps = e.records.find((r) => r.type === "REPS");
  return reps ? `${reps.valeur} rép.` : null;
}

/** Les exercices faits, le plus récent d'abord ; chacun ouvre sa page. */
function Exercices() {
  const router = useRouter();
  const requete = useQuery(optionsExercicesFaits());
  const [tout, setTout] = useState(false);
  if (requete.isPending || !requete.data) return null;
  const faits = [...requete.data].sort(
    (a, b) => Date.parse(b.derniereFois) - Date.parse(a.derniereFois),
  );
  if (faits.length === 0) return null;
  const visibles = tout ? faits : faits.slice(0, EXERCICES_VISIBLES);
  return (
    <Section
      titre="Tes exercices"
      action={
        faits.length > EXERCICES_VISIBLES ? (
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
        {visibles.map((e) => {
          const record = meilleure(e);
          return (
            <Pressable
              key={e.slug}
              onPress={() =>
                router.push({ pathname: "/exercice/[slug]", params: { slug: e.slug } })
              }
              accessibilityRole="button"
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
                <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
                  {[record ? `Record ${record}` : null, formatJourCourt(e.derniereFois, FUSEAU)]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              </View>
              <Icon as={ChevronRight} className="size-5 text-muted-foreground" />
            </Pressable>
          );
        })}
      </View>
    </Section>
  );
}

/** Les trois dernières séances, puis l'historique entier sur sa page. */
function DernieresSeances() {
  const router = useRouter();
  const requete = useInfiniteQuery(optionsSeances());
  const icones = useQuery({
    ...optionsRoutines(),
    select: (d) => new Map(d.routines.map((r) => [r.id, r.icone ?? null])),
  }).data;
  const seances = requete.data?.pages[0]?.seances.slice(0, SEANCES_VISIBLES) ?? [];
  if (seances.length === 0) return null;
  return (
    <Section
      titre="Dernières séances"
      action={
        <Button
          variant="ghost"
          className="h-12 px-2 active:bg-transparent active:opacity-60 dark:active:bg-transparent"
          onPress={() => router.push("/historique")}
        >
          <Text className="text-muted-foreground">Tout l'historique</Text>
        </Button>
      }
    >
      <View>
        {seances.map((s) => (
          <CarteSeance
            key={s.id}
            seance={s}
            icone={s.routineId ? icones?.get(s.routineId) : null}
            onOuvrir={() => router.push(`/historique/${s.id}`)}
          />
        ))}
      </View>
    </Section>
  );
}
