import { PREFERENCES_DEFAUT } from "@better-lift/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Switch, View } from "react-native";
import { FileEnvoi } from "@/components/file-envoi";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { authClient } from "@/lib/auth-client";
import { useConfirmer, useFeuille } from "@/lib/confirmation";
import { persister } from "@/lib/hors-ligne";
import { optionsPreferences, useEcrirePreferences } from "@/lib/requetes";
import { useSeance } from "@/lib/seance";
import { CHOIX_REPOS, libelleRepos } from "@/lib/temps";
import { type ChoixTheme, useChoixTheme } from "@/lib/theme-choix";
import { cn } from "@/lib/utils";
import { useVibrations } from "@/lib/vibrations";

const THEMES: Record<ChoixTheme, string> = { systeme: "Système", sombre: "Sombre", clair: "Clair" };
// Les bornes du contrat : de 1 à 7 séances par semaine.
const OBJECTIFS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Les Réglages : le compte en tête, puis l'entraînement — objectif par semaine et repos
 * par défaut (sur le compte), vibrations (sur le téléphone) —, l'affichage, et la
 * déconnexion. Le bilan, l'objectif et
 * l'export vivent sur le web. Une séance pas encore envoyée passe avant tout.
 */
export default function Reglages() {
  const router = useRouter();
  const client = useQueryClient();
  const { data: session } = authClient.useSession();
  const { file, seance } = useSeance();
  const [vibrations, reglerVibrations] = useVibrations();
  const demander = useConfirmer();
  const enAttente = file.filter((e) => e.erreur === null).length;
  const preferences = useQuery(optionsPreferences());
  const ecrire = useEcrirePreferences();
  const [theme, reglerTheme] = useChoixTheme();
  const feuille = useFeuille();
  const prefs = preferences.data ?? PREFERENCES_DEFAUT;

  const choisirRepos = () =>
    feuille({
      titre: "Repos par défaut",
      options: CHOIX_REPOS.map((sec) => ({
        libelle: sec ? libelleRepos(sec) : "Aucun",
        choisie: prefs.reposDefautSec === sec,
        onPress: () => ecrire.mutate({ ...prefs, reposDefautSec: sec }),
      })),
    });
  const choisirObjectif = () =>
    feuille({
      titre: "Objectif par semaine",
      options: [null, ...OBJECTIFS].map((n) => ({
        libelle: n ? `${n} séance${n > 1 ? "s" : ""}` : "Aucun",
        choisie: prefs.objectifHebdo === n,
        onPress: () => ecrire.mutate({ ...prefs, objectifHebdo: n }),
      })),
    });
  const choisirTheme = () =>
    feuille({
      titre: "Thème",
      options: (Object.keys(THEMES) as ChoixTheme[]).map((t) => ({
        libelle: THEMES[t],
        choisie: theme === t,
        onPress: () => reglerTheme(t),
      })),
    });

  const seDeconnecter = async () => {
    await authClient.signOut();
    // Les clés de cache ne portent pas l'utilisateur : sans ce vidage, le
    // compte suivant verrait un instant les données du précédent.
    client.clear();
    // Le cache gardé sur le disque part aussi : le compte suivant ne doit
    // jamais voir les routines du précédent, même hors ligne.
    await persister.removeClient();
    // Réglages est poussé par-dessus les onglets : revenir au pied de la pile d'abord, sinon
    // le retour depuis la connexion ramènerait aux onglets d'un compte parti.
    router.dismissAll();
    router.replace("/connexion");
  };

  // Se déconnecter avec des séances non envoyées : elles restent sur le disque,
  // mais partiraient sous le compte suivant. On prévient.
  const confirmer = () =>
    enAttente > 0 || seance
      ? demander({
          titre: "Se déconnecter ?",
          message:
            "Une séance est en cours ou attend d'être envoyée. Elle restera sur ce téléphone.",
          action: "Se déconnecter",
          annuler: "Rester connecté",
          onConfirmer: () => void seDeconnecter(),
        })
      : void seDeconnecter();

  return (
    <Ecran className="flex-1 bg-background" edges={["top", "bottom"]}>
      <View className="h-14 flex-row items-center gap-2 px-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent"
          onPress={() => router.back()}
          accessibilityLabel="Retour"
        >
          <Icon as={ChevronLeft} className="size-6 text-foreground" />
        </Button>
        <Text className="font-bold text-xl" accessibilityRole="header">
          Réglages
        </Text>
      </View>
      <ScrollView contentContainerClassName="gap-8 px-4 pb-8">
        {/* Le compte, comme l'en-tête d'un profil : l'initiale en rond, l'adresse. */}
        <View className="flex-row items-center gap-4">
          <View className="size-16 items-center justify-center rounded-full bg-secondary">
            <Text className="font-bold text-2xl">
              {(session?.user.email ?? "?").charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="font-bold text-base" numberOfLines={1}>
              {session?.user.email ?? "—"}
            </Text>
            <Text className="text-muted-foreground text-sm">
              Version {Constants.expoConfig?.version ?? "—"}
            </Text>
          </View>
        </View>

        {/* Rien en attente : la section n'existe pas. */}
        <FileEnvoi />

        <Groupe titre="Entraînement">
          <Ligne
            libelle="Objectif"
            detail="Les séances visées par semaine."
            onPress={choisirObjectif}
            inactif={!preferences.data}
          >
            <Text className="text-muted-foreground">
              {prefs.objectifHebdo ? `${prefs.objectifHebdo} par semaine` : "Aucun"}
            </Text>
          </Ligne>
          <Ligne
            libelle="Repos par défaut"
            detail="Pour les exercices sans repos propre."
            onPress={choisirRepos}
            inactif={!preferences.data}
          >
            <Text className="text-muted-foreground">
              {prefs.reposDefautSec ? libelleRepos(prefs.reposDefautSec) : "Aucun"}
            </Text>
          </Ligne>
          <Ligne libelle="Vibrations" detail="Série validée, fin du repos.">
            <Switch
              value={vibrations}
              onValueChange={reglerVibrations}
              accessibilityLabel="Vibrations"
              trackColorOnClassName="accent-primary"
              trackColorOffClassName="accent-input"
              thumbColorClassName="accent-foreground"
            />
          </Ligne>
        </Groupe>

        <Groupe titre="Affichage">
          <Ligne libelle="Thème" onPress={choisirTheme}>
            <Text className="text-muted-foreground">{THEMES[theme]}</Text>
          </Ligne>
        </Groupe>

        <Button variant="secondary" className="h-12 rounded-full" onPress={confirmer}>
          <Text className="font-semibold text-base text-destructive">Se déconnecter</Text>
        </Button>
      </ScrollView>
    </Ecran>
  );
}

/** Un groupe de réglages : son titre en gras, ses lignes sans cadre. */
function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <View className="gap-1">
      <Text className="pb-1 font-bold text-xl" accessibilityRole="header">
        {titre}
      </Text>
      {children}
    </View>
  );
}

function Ligne({
  libelle,
  detail,
  onPress,
  inactif,
  children,
}: {
  libelle: string;
  detail?: string;
  /** Une ligne qui ouvre un choix : appuyable en entier, chevron au bout. */
  onPress?: () => void;
  inactif?: boolean;
  children: ReactNode;
}) {
  const contenu = (
    <>
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold text-base">{libelle}</Text>
        {detail ? <Text className="text-muted-foreground text-sm">{detail}</Text> : null}
      </View>
      {children}
      {onPress ? <Icon as={ChevronRight} className="size-5 text-muted-foreground" /> : null}
    </>
  );
  const classe = "min-h-16 flex-row items-center gap-3 py-2";
  return onPress ? (
    <Pressable
      onPress={onPress}
      disabled={inactif}
      className={cn(classe, "active:opacity-60", inactif && "opacity-50")}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactif }}
    >
      {contenu}
    </Pressable>
  ) : (
    <View className={classe}>{contenu}</View>
  );
}
