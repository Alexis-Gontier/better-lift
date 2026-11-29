import {
  ajouterExercices,
  ajouterSerieBrouillon,
  type Brouillon,
  brouillonValide,
  deplacerAvecGroupes,
  empreinte,
  groupes,
  lierAuSuivant,
  modifierRepos,
  modifierSerieBrouillon,
  peutLierAuSuivant,
  remplacerExerciceBrouillon,
  retirerDuGroupe,
  retirerExerciceBrouillon,
  retirerSerieBrouillon,
  roleRepos,
  versBrouillon,
  versSaisie,
} from "@better-lift/shared";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { usePreventRemove } from "expo-router/react-navigation";
import { Plus, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { CarteExerciceEdition } from "@/components/routine/edition/carte-exercice-edition";
import { RepereSuperset } from "@/components/seance/repere-superset";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Chargement, Erreur, Vide } from "@/components/ui/etats";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Text } from "@/components/ui/text";
import { attendreChoix } from "@/lib/choix-exercices";
import { useConfirmer } from "@/lib/confirmation";
import { ouvrirReorganisation, versElements } from "@/lib/reorganisation";
import { optionsRoutine, useCreerRoutine, useMettreAJourRoutine } from "@/lib/requetes";
import { SYSTEME_UNITES } from "@/lib/unites";

/** Où aller une fois enregistré : la garde de sortie doit être levée AVANT de naviguer. */
type Sortie = { vers: "retour" } | { vers: "page"; id: string } | null;

/**
 * L'éditeur d'une routine, comme celui de Hevy : `?id=` la modifie, sans paramètre il en
 * crée une. Tout se fait sur une copie de travail (`Brouillon`) ; rien ne part avant
 * « Enregistrer », et quitter avec des changements demande confirmation.
 */
export default function EditerRoutine() {
  const router = useRouter();
  const navigation = useNavigation();
  const confirmer = useConfirmer();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const detail = useQuery({ ...optionsRoutine(id ?? ""), enabled: !!id });
  const creer = useCreerRoutine();
  const maj = useMettreAJourRoutine();

  const [b, setB] = useState<Brouillon | null>(() =>
    id ? null : versBrouillon(null, SYSTEME_UNITES),
  );
  // La copie du moment, lue par les rappels des modales (réorganiser, choisir) : un dépôt
  // suivi d'un autre dans la même frame partirait sinon d'un état périmé.
  const courant = useRef(b);
  const initiale = useRef(b ? empreinte(b) : "");
  const [sortie, setSortie] = useState<Sortie>(null);

  // Modifier : la copie se fait UNE fois, à la première lecture ; une relecture de fond
  // n'écrase pas ce qu'on a commencé à changer.
  useEffect(() => {
    if (!detail.data || courant.current) return;
    const lu = versBrouillon(detail.data, SYSTEME_UNITES);
    courant.current = lu;
    initiale.current = empreinte(lu);
    setB(lu);
  }, [detail.data]);

  const changer = (f: (x: Brouillon) => Brouillon) => {
    if (!courant.current) return null;
    const apres = f(courant.current);
    courant.current = apres;
    setB(apres);
    return apres;
  };

  const modifie = b !== null && empreinte(b) !== initiale.current;
  usePreventRemove(modifie && sortie === null, ({ data }) =>
    confirmer({
      titre: "Abandonner les modifications ?",
      message: "Elles ne seront pas enregistrées.",
      action: "Abandonner",
      annuler: "Continuer",
      onConfirmer: () => navigation.dispatch(data.action),
    }),
  );

  // La garde levée au rendu précédent, on peut partir.
  useEffect(() => {
    if (sortie?.vers === "retour") router.back();
    else if (sortie?.vers === "page")
      router.replace({ pathname: "/routine/[id]", params: { id: sortie.id } });
  }, [sortie, router]);

  const envoi = id ? maj : creer;
  const valide = b !== null && brouillonValide(b, SYSTEME_UNITES);

  const enregistrer = () => {
    if (!b || !valide || envoi.isPending) return;
    const saisie = versSaisie(b, SYSTEME_UNITES);
    if (id) maj.mutate({ id, saisie }, { onSuccess: () => setSortie({ vers: "retour" }) });
    else
      creer.mutate(saisie, {
        onSuccess: (r) => setSortie(r ? { vers: "page", id: r.id } : { vers: "retour" }),
      });
  };

  const ajouter = () => {
    attendreChoix((choix) => changer((x) => ajouterExercices(x, choix)));
    router.push("/choisir-exercices");
  };

  const remplacer = (iE: number) => {
    attendreChoix(([c]) => {
      if (c) changer((x) => remplacerExerciceBrouillon(x, iE, c));
    });
    router.push("/choisir-exercices?mode=remplacer");
  };

  const elements = (x: Brouillon) =>
    versElements(
      x.exercices,
      x.exercices.map((e) => e.cle),
    );
  const reorganiser = () => {
    if (!courant.current) return;
    ouvrirReorganisation(elements(courant.current), (de, vers) => {
      const apres = changer((x) => ({
        ...x,
        exercices: deplacerAvecGroupes(x.exercices, de, vers),
      }));
      return apres ? elements(apres) : [];
    });
    router.push("/reorganiser");
  };

  const entete = (
    <View className="h-14 flex-row items-center gap-2 px-2">
      <Button
        variant="ghost"
        size="icon"
        className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
        onPress={() => router.back()}
        accessibilityLabel="Fermer"
      >
        <Icon as={X} className="size-6 text-foreground" />
      </Button>
      <Text className="flex-1 font-bold text-xl" accessibilityRole="header" numberOfLines={1}>
        {id ? "Modifier la routine" : "Nouvelle routine"}
      </Text>
      <Button
        className="h-10 rounded-full px-5"
        disabled={!valide || envoi.isPending}
        onPress={enregistrer}
      >
        <Text className="font-semibold">Enregistrer</Text>
      </Button>
    </View>
  );

  const corps = () => {
    if (id && !b) {
      if (detail.isPending && detail.fetchStatus === "paused") {
        return <Vide titre="Hors ligne" message="La routine apparaîtra au retour du réseau." />;
      }
      if (detail.isError) {
        return (
          <Erreur
            message="La routine n'a pas pu se charger."
            onReessayer={() => detail.refetch()}
          />
        );
      }
      return <Chargement forme="routine" />;
    }
    if (!b) return null;
    const blocs = groupes(b.exercices);
    const vide = b.exercices.length === 0;
    return (
      <ScrollView
        contentContainerClassName="gap-4 px-4 pt-2 pb-24"
        keyboardShouldPersistTaps="handled"
      >
        {envoi.error ? (
          <Text className="text-destructive" accessibilityLiveRegion="polite">
            {envoi.error.message}
          </Text>
        ) : null}
        <Input
          value={b.nom}
          onChangeText={(nom) => changer((x) => ({ ...x, nom }))}
          placeholder="Nom de la routine"
          maxLength={100}
          className="h-14 rounded-xl px-4 text-base"
          accessibilityLabel="Nom de la routine"
        />
        <Input
          value={b.note ?? ""}
          onChangeText={(note) => changer((x) => ({ ...x, note }))}
          placeholder="Note (facultatif)"
          multiline
          maxLength={500}
          className="h-auto min-h-14 rounded-xl px-4 py-3 text-base"
          accessibilityLabel="Note de la routine"
        />

        <View className="pt-4">
          {b.exercices.map((e, iE) => {
            const g = blocs.find((x) => x.debut <= iE && iE <= x.fin) ?? null;
            return (
              <RepereSuperset key={e.cle} groupe={g} index={iE}>
                <CarteExerciceEdition
                  exercice={e}
                  repos={roleRepos(b.exercices, iE)}
                  peutLier={peutLierAuSuivant(b.exercices, iE)}
                  dernier={iE === b.exercices.length - 1}
                  dansGroupe={g !== null}
                  onModifierSerie={(iS, patch) =>
                    changer((x) => modifierSerieBrouillon(x, iE, iS, patch))
                  }
                  onAjouterSerie={() => changer((x) => ajouterSerieBrouillon(x, iE))}
                  onRetirerSerie={(iS) => changer((x) => retirerSerieBrouillon(x, iE, iS))}
                  onRepos={(repos) => changer((x) => modifierRepos(x, iE, repos))}
                  onReorganiser={reorganiser}
                  onRemplacer={() => remplacer(iE)}
                  onRetirer={() => changer((x) => retirerExerciceBrouillon(x, iE))}
                  onLier={() =>
                    changer((x) => ({ ...x, exercices: lierAuSuivant(x.exercices, iE) }))
                  }
                  onDelier={() =>
                    changer((x) => ({ ...x, exercices: retirerDuGroupe(x.exercices, iE) }))
                  }
                />
              </RepereSuperset>
            );
          })}
          {/* Sans exercice, rien d'autre à faire : ajouter devient l'action pleine. */}
          <Button
            variant={vide ? "default" : "secondary"}
            className="h-12 rounded-full"
            onPress={ajouter}
          >
            <Icon
              as={Plus}
              className={vide ? "size-5 text-primary-foreground" : "size-5 text-foreground"}
            />
            <Text className="font-semibold">Ajouter un exercice</Text>
          </Button>
        </View>
      </ScrollView>
    );
  };

  return (
    <Ecran className="flex-1 bg-background">
      {entete}
      {corps()}
    </Ecran>
  );
}
