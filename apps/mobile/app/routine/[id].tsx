import {
  dureeRoutine,
  groupeDe,
  type IconeRoutine,
  ilYa,
  joursEcoules,
  versBrouillon,
  versSaisie,
} from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, EllipsisVertical, Pencil, Play, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { CarteExerciceRoutine, SeriesRoutine } from "@/components/routine/carte-exercice-routine";
import { CarteMuscles } from "@/components/routine/carte-muscles";
import { ChoixIcone } from "@/components/routine/choix-icone";
import { RepereSuperset } from "@/components/seance/repere-superset";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { Feuille } from "@/components/ui/feuille";
import { FeuilleBasse } from "@/components/ui/feuille-basse";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { useConfirmer, useInformer } from "@/lib/confirmation";
import { useDemarrer } from "@/lib/demarrer";
import { FUSEAU } from "@/lib/fuseau";
import { dessinIcone } from "@/lib/icones-routine";
import {
  optionsRoutine,
  optionsRoutines,
  useMettreAJourRoutine,
  useSupprimerRoutine,
} from "@/lib/requetes";
import { SYSTEME_UNITES } from "@/lib/unites";

const _pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/**
 * La page d'une routine, comme une activité de Strava : les muscles qu'elle travaille en
 * tête, son icône (qui se change d'un appui) et son nom, quatre chiffres, « Commencer », puis
 * ses exercices en liste ; un exercice ouvre ses séries en feuille.
 */
export default function PageRoutine() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useQuery(optionsRoutine(id));
  // Durée et dernière fois : le résumé de la liste, déjà en cache.
  const resume = useQuery({
    ...optionsRoutines(),
    select: (d) => d.routines.find((r) => r.id === id),
  }).data;
  const { routine: lancer, ouverture } = useDemarrer();
  const maj = useMettreAJourRoutine();
  const [choixIcone, setChoixIcone] = useState(false);
  // L'exercice dont les séries sont ouvertes en feuille, par position.
  const [ouvert, setOuvert] = useState<number | null>(null);
  const [menu, setMenu] = useState(false);
  const supprimer = useSupprimerRoutine();
  const confirmer = useConfirmer();
  const informer = useInformer();

  // Ses séances passées gardent leur place dans l'historique (le lien à la routine se vide).
  const demanderSuppression = () =>
    confirmer({
      titre: `Supprimer « ${detail.data?.nom ?? "la routine"} » ?`,
      message: "Ses séances passées restent dans l'historique.",
      action: "Supprimer la routine",
      icone: Trash2,
      annuler: "Garder la routine",
      onConfirmer: () =>
        supprimer.mutate(id, {
          onSuccess: () => router.back(),
          onError: (e) => informer("Routine gardée", e.message),
        }),
    });
  // Le triangle plein : `fill` ne passe pas par les classes, on lit le token.
  const encre = useCSSVariable("--color-primary-foreground") as string;

  const entete = (
    <View className="h-14 flex-row items-center justify-between px-2">
      <Button
        variant="ghost"
        size="icon"
        className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
        onPress={() => router.back()}
        accessibilityLabel="Retour"
      >
        <Icon as={ChevronLeft} className="size-6 text-foreground" />
      </Button>
      <View className="flex-row">
        {detail.data ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
              onPress={() => router.push({ pathname: "/routine/editer", params: { id } })}
              accessibilityLabel="Modifier la routine"
            >
              <Icon as={Pencil} className="size-6 text-foreground" />
            </Button>
            {/* L'action rare et destructive à part, derrière le ⋮. */}
            <Button
              variant="ghost"
              size="icon"
              className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
              onPress={() => setMenu(true)}
              accessibilityLabel="Plus d'actions"
            >
              <Icon as={EllipsisVertical} className="size-6 text-foreground" />
            </Button>
          </>
        ) : null}
      </View>
    </View>
  );

  const corps = () => {
    if (detail.isPending && detail.fetchStatus === "paused") {
      return <Vide titre="Hors ligne" message="La routine apparaîtra au retour du réseau." />;
    }
    if (detail.isPending) return <Chargement forme="routine" />;
    if (detail.isError && !detail.data) {
      return (
        <Erreur message="La routine n'a pas pu se charger." onReessayer={() => detail.refetch()} />
      );
    }
    const routine = detail.data;
    const exercices = routine.exercices;
    // L'icône affichée : celle qu'on vient de choisir, le temps que l'écriture revienne.
    const icone =
      (maj.isPending ? maj.variables?.saisie.icone : undefined) ?? routine.icone ?? null;
    const changerIcone = (nouvelle: IconeRoutine) =>
      maj.mutate({
        id: routine.id,
        saisie: {
          ...versSaisie(versBrouillon(routine, SYSTEME_UNITES), SYSTEME_UNITES),
          icone: nouvelle,
        },
      });
    const nbSeries = exercices.reduce((n, e) => n + e.series.length, 0);

    return (
      <ScrollView contentContainerClassName="gap-8 px-4 pb-8">
        {/* Les muscles en tête : c'est l'image de la routine, comme la carte d'une course. */}
        {exercices.length > 0 ? <CarteMuscles exercices={exercices} nu /> : null}

        <View className="gap-2">
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => setChoixIcone(true)}
              disabled={exercices.length === 0}
              accessibilityRole="button"
              accessibilityLabel="Changer l'icône"
              className="size-12 items-center justify-center rounded-xl bg-secondary active:opacity-60"
            >
              <Icon as={dessinIcone(icone)} className="size-6 text-foreground" />
            </Pressable>
            <Text
              className="flex-1 font-bold text-3xl tracking-tight"
              accessibilityRole="header"
              numberOfLines={2}
            >
              {routine.nom}
            </Text>
          </View>
          <View className="gap-1">
            {routine.note ? <Text className="text-base">{routine.note}</Text> : null}
            {maj.isError ? (
              <Text className="text-destructive text-sm">{maj.error.message}</Text>
            ) : null}
          </View>
        </View>

        {exercices.length === 0 ? (
          <Vide titre="Routine vide" message="Ajoute-lui des exercices avec le crayon, en haut." />
        ) : (
          <>
            <View className="flex-row flex-wrap gap-y-5">
              <Chiffre libelle="Exercices" valeur={String(exercices.length)} />
              <Chiffre libelle="Séries" valeur={String(nbSeries)} />
              <Chiffre
                libelle="Durée"
                valeur={resume ? dureeRoutine(resume.dureeEstimeeSec) : "—"}
              />
              <Chiffre
                libelle="Dernière fois"
                valeur={
                  resume
                    ? ilYa(
                        resume.derniereSeance ? joursEcoules(resume.derniereSeance, FUSEAU) : null,
                      )
                    : "—"
                }
              />
            </View>

            <Button
              className="h-14 rounded-full"
              onPress={() => void lancer(routine.id)}
              disabled={!!ouverture}
              accessibilityLabel={`Commencer ${routine.nom}`}
            >
              {ouverture ? (
                <ActivityIndicator colorClassName="accent-primary-foreground" />
              ) : (
                <Icon as={Play} fill={encre} className="size-5 text-primary-foreground" />
              )}
              <Text className="font-semibold text-base">Commencer</Text>
            </Button>

            <View>
              <View className="min-h-12 justify-center">
                <Text className="font-bold text-xl" accessibilityRole="header">
                  Exercices
                </Text>
              </View>
              {exercices.map((e, i) => (
                <RepereSuperset key={`${e.slug}-${i}`} groupe={groupeDe(exercices, i)} index={i}>
                  <CarteExerciceRoutine exercice={e} onOuvrir={() => setOuvert(i)} />
                </RepereSuperset>
              ))}
            </View>
          </>
        )}
        <ChoixIcone
          visible={choixIcone}
          actuelle={icone}
          onChoisir={changerIcone}
          onFermer={() => setChoixIcone(false)}
        />
      </ScrollView>
    );
  };

  const choisi = ouvert === null ? undefined : detail.data?.exercices[ouvert];
  return (
    <Ecran className="flex-1 bg-background" edges={["top", "bottom"]}>
      {entete}
      {corps()}
      <FeuilleBasse visible={!!choisi} onFermer={() => setOuvert(null)}>
        {choisi ? (
          <SeriesRoutine
            exercice={choisi}
            onVoir={() => {
              setOuvert(null);
              router.push({ pathname: "/exercice/[slug]", params: { slug: choisi.slug } });
            }}
          />
        ) : null}
      </FeuilleBasse>
      <Feuille
        visible={menu}
        titre={detail.data?.nom}
        options={[
          {
            libelle: "Supprimer la routine",
            icone: Trash2,
            danger: true,
            onPress: demanderSuppression,
          },
        ]}
        onFermer={() => setMenu(false)}
      />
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
