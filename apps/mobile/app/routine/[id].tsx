import {
  dureeRoutine,
  groupeDe,
  type IconeRoutine,
  ilYa,
  joursEcoules,
  LIBELLE_ZONE,
  versBrouillon,
  versSaisie,
  zonesTravaillees,
} from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ChevronLeft,
  EllipsisVertical,
  Pencil,
  PersonStanding,
  Play,
  Trash2,
} from "lucide-react-native";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useCSSVariable } from "uniwind";
import { CarteExerciceRoutine } from "@/components/routine/carte-exercice-routine";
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

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/**
 * La page d'une routine, comme celle d'une playlist de Spotify : sa grande tuile,
 * son nom, ses repères, puis « Commencer » — c'est d'ici qu'elle se lance. La tuile
 * change l'icône. Chaque exercice ouvre sa page.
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
  const [muscles, setMuscles] = useState(false);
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
        {/* Le corps, face et dos, s'ouvre en feuille : il n'encombre pas la page. */}
        {(detail.data?.exercices.length ?? 0) > 0 ? (
          <Button
            variant="ghost"
            size="icon"
            className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
            onPress={() => setMuscles(true)}
            accessibilityLabel="Muscles travaillés"
          >
            <Icon as={PersonStanding} className="size-6 text-foreground" />
          </Button>
        ) : null}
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
    // Les muscles principaux, en une ligne sous les repères.
    const principales = zonesTravaillees(exercices)
      .filter((z) => z.niveau === "principal")
      .map((z) => LIBELLE_ZONE[z.zone])
      .join(" · ");
    const meta = [
      pluriel(exercices.length, "exercice"),
      resume ? dureeRoutine(resume.dureeEstimeeSec) : null,
      resume
        ? ilYa(resume.derniereSeance ? joursEcoules(resume.derniereSeance, FUSEAU) : null)
        : null,
    ].filter(Boolean);

    return (
      <ScrollView contentContainerClassName="gap-5 px-4 pb-8">
        <View className="items-center pt-2">
          <Pressable
            onPress={() => setChoixIcone(true)}
            disabled={exercices.length === 0}
            accessibilityRole="button"
            accessibilityLabel="Changer l'icône"
            className="size-40 items-center justify-center rounded-3xl bg-secondary active:opacity-60"
          >
            <Icon as={dessinIcone(icone)} className="size-20 text-foreground" />
            <View className="absolute right-2 bottom-2 size-9 items-center justify-center rounded-full bg-background">
              <Icon as={Pencil} className="size-4 text-foreground" />
            </View>
          </Pressable>
        </View>
        {/* Le nom à gauche, le rond de lecture à droite, comme une playlist de Spotify. */}
        <View className="flex-row items-end gap-4">
          <View className="flex-1 gap-1">
            <Text className="font-bold text-3xl tracking-tight" accessibilityRole="header">
              {routine.nom}
            </Text>
            <Text className="text-muted-foreground tabular-nums">{meta.join(" · ")}</Text>
            {principales ? (
              <Text className="text-muted-foreground text-sm" numberOfLines={2}>
                {principales}
              </Text>
            ) : null}
            {maj.isError ? (
              <Text className="text-destructive text-sm">{maj.error.message}</Text>
            ) : null}
          </View>
          {exercices.length > 0 ? (
            <Pressable
              onPress={() => void lancer(routine.id)}
              disabled={!!ouverture}
              accessibilityRole="button"
              accessibilityLabel={`Commencer ${routine.nom}`}
              className="size-16 items-center justify-center rounded-full bg-primary active:opacity-60"
            >
              {ouverture ? (
                <ActivityIndicator colorClassName="accent-primary-foreground" />
              ) : (
                // Décalé d'un cheveu : le triangle paraît centré quand son centre de gravité l'est.
                <Icon as={Play} fill={encre} className="ml-1 size-7 text-primary-foreground" />
              )}
            </Pressable>
          ) : null}
        </View>
        {exercices.length === 0 ? (
          <Vide titre="Routine vide" message="Ajoute-lui des exercices avec le crayon, en haut." />
        ) : (
          <>
            {routine.note ? <Text className="text-muted-foreground">{routine.note}</Text> : null}
            <View>
              <View className="min-h-12 justify-center">
                <Text className="font-bold text-xl" accessibilityRole="header">
                  Exercices
                </Text>
              </View>
              {exercices.map((e, i) => (
                <RepereSuperset key={`${e.slug}-${i}`} groupe={groupeDe(exercices, i)} index={i}>
                  <CarteExerciceRoutine
                    exercice={e}
                    onOuvrir={() =>
                      router.push({ pathname: "/exercice/[slug]", params: { slug: e.slug } })
                    }
                  />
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

  return (
    <Ecran className="flex-1 bg-background" edges={["top", "bottom"]}>
      {entete}
      {corps()}
      <FeuilleBasse visible={muscles} onFermer={() => setMuscles(false)}>
        <View className="gap-3 px-2 pb-2">
          <Text className="font-semibold text-lg" accessibilityRole="header">
            Muscles travaillés
          </Text>
          <CarteMuscles exercices={detail.data?.exercices ?? []} nu />
        </View>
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
