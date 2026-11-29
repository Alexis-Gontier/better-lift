import { parDossier, type RoutineResume } from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ArrowDownUp, History, LayoutGrid, List, Play, Plus, Settings } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { DossierRoutines } from "@/components/accueil/dossier-routines";
import { CarteRecente, LigneRoutine, TuileRoutine } from "@/components/accueil/ligne-routine";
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

/** Combien de routines récentes en haut de page : deux rangées de deux, comme Spotify. */
const NB_RECENTES = 4;

const boutonIcone =
  "size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent";

/**
 * L'accueil, seule page de l'application : les routines faites en dernier en cartes
 * basses, la séance vide, puis toutes les routines rangées par dossier. Comme la
 * bibliothèque de Spotify, le tri se règle à gauche, le format (liste ou grille de trois)
 * à droite. L'historique et les réglages s'ouvrent de l'en-tête. Une routine s'ouvre d'un
 * appui et se lance depuis sa page.
 */
export default function Accueil() {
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
          <>
            <Button
              variant="ghost"
              size="icon"
              className={boutonIcone}
              onPress={() => router.push("/historique")}
              accessibilityLabel="Historique"
            >
              <Icon as={History} className="size-6 text-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={boutonIcone}
              onPress={() => router.push("/reglages")}
              accessibilityLabel="Réglages"
            >
              <Icon as={Settings} className="size-6 text-foreground" />
            </Button>
          </>
        }
      />
      <ListeRoutines
        format={format}
        tri={tri}
        actions={
          <View className="flex-row gap-3">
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
        }
        reglages={
          <View className="-mx-2 flex-row items-center justify-between">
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
              className={boutonIcone}
              onPress={() => regler({ format: grille ? "liste" : "grille" })}
              accessibilityLabel={grille ? "Afficher en liste" : "Afficher en grille"}
            >
              <Icon as={grille ? List : LayoutGrid} className="size-5 text-foreground" />
            </Button>
          </View>
        }
      />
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

/** Les dernières routines faites, la plus récente en tête ; aucune faite, rien. */
function Recentes({
  routines,
  onOuvrir,
}: {
  routines: RoutineResume[];
  onOuvrir: (r: RoutineResume) => void;
}) {
  const recentes = trierRoutines(routines, "recentes")
    .filter((r) => r.derniereSeance)
    .slice(0, NB_RECENTES);
  if (recentes.length === 0) return null;
  return (
    <View className="-m-1 flex-row flex-wrap">
      {recentes.map((r) => (
        <View key={r.id} className="w-1/2 p-1">
          <CarteRecente routine={r} onOuvrir={() => onOuvrir(r)} />
        </View>
      ))}
    </View>
  );
}

function ListeRoutines({
  format,
  tri,
  actions,
  reglages,
}: {
  format: FormatRoutines;
  tri: TriRoutines;
  /** Nouvelle routine, séance vide : toujours là, même sans routine ni réseau. */
  actions: ReactNode;
  /** Le tri et le format, qui n'ont de sens qu'avec des routines. */
  reglages: ReactNode;
}) {
  const router = useRouter();
  const requete = useQuery(optionsRoutines());
  // Les dossiers repliés, le temps que l'app reste ouverte : tout s'ouvre déplié.
  const [replies, setReplies] = useState<ReadonlySet<string>>(() => new Set());
  const tirer = useTirerPourRafraichir(() => requete.refetch());

  const seul = (etat: ReactNode) => (
    <View className="flex-1">
      <View className="px-4 pb-1">{actions}</View>
      {etat}
    </View>
  );
  if (requete.isPending && requete.fetchStatus === "paused") {
    return seul(
      <Vide titre="Hors ligne" message="Les routines apparaîtront au retour du réseau." />,
    );
  }
  if (requete.isPending) return seul(<Chargement forme="routines" />);
  if (requete.isError && !requete.data) {
    return seul(
      <Erreur
        message="Les routines n'ont pas pu se charger."
        onReessayer={() => requete.refetch()}
      />,
    );
  }
  const { routines, dossiers } = requete.data;
  if (routines.length === 0) {
    return seul(
      <Vide titre="Pas encore de routine." message="Crée-la avec « Nouvelle routine »." />,
    );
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
      // Toute la page défile d'un bloc : les récentes et les actions partent avec la liste.
      ListHeaderComponent={
        <View className="gap-4 pt-1">
          <Recentes routines={routines} onOuvrir={ouvrir} />
          {actions}
          {reglages}
        </View>
      }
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
