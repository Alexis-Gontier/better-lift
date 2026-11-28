import { parDossier, type RoutineResume } from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ArrowDownUp, LayoutGrid, List, Play, Plus, Settings } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { DossierRoutines } from "@/components/accueil/dossier-routines";
import { LigneRoutine, TuileRoutine } from "@/components/accueil/ligne-routine";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { Feuille } from "@/components/ui/feuille";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { TitreOnglet } from "@/components/ui/titre-onglet";
import { useDemarrer } from "@/lib/demarrer";
import {
  type FormatRoutines,
  LIBELLES_TRI,
  type TriRoutines,
  trierRoutines,
  useAffichageRoutines,
} from "@/lib/format-routines";
import { useTirerPourRafraichir } from "@/lib/rafraichir";
import { optionsRoutines } from "@/lib/requetes";

/**
 * L'onglet Routines : la séance vide, puis les routines rangées par dossier.
 * Comme la bibliothèque de Spotify, le tri se règle à gauche, le format (liste
 * ou grille de trois) à droite. Une routine s'ouvre d'un appui et se lance depuis
 * sa page. La séance en cours s'affiche au-dessus de la barre d'onglets.
 */
export default function Routines() {
  const router = useRouter();
  const { vide } = useDemarrer();
  const [{ format, tri }, regler] = useAffichageRoutines();
  const [choixTri, setChoixTri] = useState(false);
  const grille = format === "grille";
  return (
    <Ecran className="flex-1 bg-background" edges={["top"]}>
      <TitreOnglet
        titre="Routines"
        actions={
          <Button
            variant="ghost"
            size="icon"
            className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
            onPress={() => router.push("/reglages")}
            accessibilityLabel="Réglages"
          >
            <Icon as={Settings} className="size-6 text-foreground" />
          </Button>
        }
      />
      <View className="flex-row gap-3 px-4 pb-1">
        <Button
          variant="secondary"
          className="h-12 flex-1 rounded-full"
          onPress={() => router.push("/routine/editer")}
        >
          <Icon as={Plus} className="size-5 text-foreground" />
          <Text className="font-semibold text-base" numberOfLines={1}>
            Nouvelle routine
          </Text>
        </Button>
        <Button
          variant="secondary"
          className="h-12 flex-1 rounded-full"
          onPress={() => void vide()}
        >
          <Icon as={Play} className="size-5 text-foreground" />
          <Text className="font-semibold text-base" numberOfLines={1}>
            Séance vide
          </Text>
        </Button>
      </View>
      <View className="flex-row items-center justify-between pr-2 pl-2">
        <Pressable
          onPress={() => setChoixTri(true)}
          accessibilityRole="button"
          accessibilityLabel={`Trier : ${LIBELLES_TRI[tri]}`}
          className="min-h-12 flex-row items-center gap-2 rounded-full px-2 active:opacity-60"
        >
          <Icon as={ArrowDownUp} className="size-4 text-foreground" />
          <Text className="font-semibold text-sm">{LIBELLES_TRI[tri]}</Text>
        </Pressable>
        <Button
          variant="ghost"
          size="icon"
          className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
          onPress={() => regler({ format: grille ? "liste" : "grille" })}
          accessibilityLabel={grille ? "Afficher en liste" : "Afficher en grille"}
        >
          <Icon as={grille ? List : LayoutGrid} className="size-5 text-foreground" />
        </Button>
      </View>
      <ListeRoutines format={format} tri={tri} />
      <Feuille
        visible={choixTri}
        titre="Trier par"
        onFermer={() => setChoixTri(false)}
        options={(Object.keys(LIBELLES_TRI) as TriRoutines[]).map((t) => ({
          libelle: LIBELLES_TRI[t],
          choisie: t === tri,
          onPress: () => regler({ tri: t }),
        }))}
      />
    </Ecran>
  );
}

function ListeRoutines({ format, tri }: { format: FormatRoutines; tri: TriRoutines }) {
  const router = useRouter();
  const requete = useQuery(optionsRoutines());
  // Les dossiers repliés, le temps que l'app reste ouverte : tout s'ouvre déplié.
  const [replies, setReplies] = useState<ReadonlySet<string>>(() => new Set());
  const tirer = useTirerPourRafraichir(() => requete.refetch());

  if (requete.isPending && requete.fetchStatus === "paused") {
    return <Vide titre="Hors ligne" message="Les routines apparaîtront au retour du réseau." />;
  }
  if (requete.isPending) return <Chargement forme="routines" />;
  if (requete.isError && !requete.data) {
    return (
      <Erreur
        message="Les routines n'ont pas pu se charger."
        onReessayer={() => requete.refetch()}
      />
    );
  }
  const { routines, dossiers } = requete.data;
  if (routines.length === 0) {
    return <Vide titre="Pas encore de routine." message="Crée-la avec « Nouvelle routine »." />;
  }

  // Le tri s'applique dans chaque dossier.
  const groupes = parDossier(trierRoutines(routines, tri), dossiers);
  // Aucun dossier : une liste simple, sans tête « Sans dossier ».
  const sansDossiers = groupes.length === 1 && groupes[0]?.dossier === null;
  const basculer = (cle: string) =>
    setReplies((avant) => {
      const apres = new Set(avant);
      if (!apres.delete(cle)) apres.add(cle);
      return apres;
    });
  const ouvrir = (r: RoutineResume) => router.push(`/routine/${r.id}`);
  const cartes = (liste: RoutineResume[]) =>
    format === "grille" ? (
      // Trois par rangée : chaque tuile prend un tiers, le blanc vient de son padding.
      <View className="-mx-1 flex-row flex-wrap">
        {liste.map((r) => (
          <View key={r.id} className="w-1/3 p-1">
            <TuileRoutine routine={r} onOuvrir={() => ouvrir(r)} />
          </View>
        ))}
      </View>
    ) : (
      <View className="gap-1">
        {liste.map((r) => (
          <LigneRoutine key={r.id} routine={r} onOuvrir={() => ouvrir(r)} />
        ))}
      </View>
    );

  return (
    <FlatList
      className="flex-1"
      contentContainerClassName="gap-3 px-4 pb-4"
      data={groupes}
      keyExtractor={(g) => g.dossier?.id ?? "-"}
      refreshing={tirer.refreshing}
      onRefresh={tirer.onRefresh}
      renderItem={({ item }) => {
        if (sansDossiers) return cartes(item.routines);
        const cle = item.dossier?.id ?? "-";
        return (
          <DossierRoutines
            nom={item.dossier?.nom ?? null}
            nombre={item.routines.length}
            ouvert={!replies.has(cle)}
            onBasculer={() => basculer(cle)}
          >
            {item.routines.length > 0 ? (
              cartes(item.routines)
            ) : (
              <Text className="pb-2 pl-7 text-muted-foreground text-sm">Aucune routine.</Text>
            )}
          </DossierRoutines>
        );
      }}
    />
  );
}
