import {
  bilanSeance,
  formaterCharge,
  LIBELLE_ZONE,
  type SeanceEnCours,
  secondesEcoulees,
  zonesTravaillees,
} from "@better-lift/shared";
import { useQueries } from "@tanstack/react-query";
import { ChevronDown, PersonStanding } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { CarteMuscles } from "@/components/routine/carte-muscles";
import { Button } from "@/components/ui/button";
import { FeuilleBasse } from "@/components/ui/feuille-basse";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { optionsExercice } from "@/lib/requetes";
import { formaterDuree } from "@/lib/temps";
import { SYSTEME_UNITES } from "@/lib/unites";
import { cn } from "@/lib/utils";
import { PLAFOND_TEXTE_DENSE } from "./texte-dense";

const ROND =
  "size-12 rounded-full active:bg-transparent active:opacity-60 dark:active:bg-transparent";

/**
 * L'en-tête de la séance, comme Hevy : replier, le nom, les muscles, Terminer ; dessous
 * la durée, le volume, les séries. Les muscles déjà travaillés s'ouvrent dans une
 * feuille, par l'icône des pages de routine et d'exercice. Les muscles viennent de la fiche de chaque
 * exercice (gardée hors ligne) : la séance n'en porte pas.
 */
export function EnTeteSeance({
  seance,
  maintenant,
  onReplier,
  onTerminer,
}: {
  seance: SeanceEnCours;
  maintenant: Date;
  onReplier: () => void;
  onTerminer: () => void;
}) {
  const [grand, setGrand] = useState(false);
  const bilan = bilanSeance(seance);
  const totalSeries = seance.exercices.reduce((n, e) => n + e.series.length, 0);
  // Les exercices où au moins une série est faite : les muscles « faits ».
  const faits = [
    ...new Set(seance.exercices.filter((e) => e.series.some((x) => x.faite)).map((e) => e.slug)),
  ];
  const fiches = useQueries({ queries: faits.map((slug) => optionsExercice(slug)) });
  const exercices = fiches.flatMap((f) =>
    f.data ? [{ musclePrincipal: f.data.cible, musclesSecondaires: f.data.secondaires }] : [],
  );
  const zones = zonesTravaillees(exercices);

  return (
    <View className="gap-3 px-4 pt-2 pb-3">
      <View className="flex-row items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className={cn("-ml-2", ROND)}
          onPress={onReplier}
          accessibilityLabel="Replier la séance"
        >
          <Icon as={ChevronDown} className="size-6 text-foreground" />
        </Button>
        <Text className="flex-1 font-bold text-xl" numberOfLines={1} accessibilityRole="header">
          {seance.nom}
        </Text>
        <Button
          variant="ghost"
          size="icon"
          className={cn(ROND, zones.length === 0 && "opacity-40")}
          onPress={() => setGrand(true)}
          disabled={zones.length === 0}
          accessibilityLabel={
            zones.length === 0
              ? "Aucun muscle travaillé pour l'instant"
              : `Muscles travaillés : ${zones.map((z) => LIBELLE_ZONE[z.zone]).join(", ")}`
          }
        >
          <Icon as={PersonStanding} className="size-6 text-foreground" />
        </Button>
        {/* Secondaire : terminer n'est pas l'action courante d'une séance. */}
        <Button variant="secondary" className="h-10 rounded-full px-5" onPress={onTerminer}>
          <Text className="font-semibold">Terminer</Text>
        </Button>
      </View>

      <View className="flex-row">
        <Chiffre
          libelle="Durée"
          valeur={formaterDuree(secondesEcoulees(seance.debut, maintenant))}
        />
        <Chiffre libelle="Volume" valeur={formaterCharge(bilan.volumeKg, SYSTEME_UNITES)} />
        <Chiffre libelle="Séries" valeur={`${bilan.seriesFaites}/${totalSeries}`} />
      </View>

      <View
        className="h-1 overflow-hidden rounded-full bg-secondary"
        accessibilityLabel={`${bilan.seriesFaites} séries faites sur ${totalSeries}`}
      >
        <View
          className="h-1 rounded-full bg-primary"
          style={{ width: `${totalSeries ? (bilan.seriesFaites / totalSeries) * 100 : 0}%` }}
        />
      </View>

      <FeuilleBasse visible={grand} onFermer={() => setGrand(false)}>
        <View className="gap-3 px-2 pb-2">
          <Text className="font-bold text-xl" accessibilityRole="header">
            Muscles travaillés
          </Text>
          <CarteMuscles exercices={exercices} nu />
        </View>
      </FeuilleBasse>
    </View>
  );
}

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View className="flex-1 gap-0.5">
      <Text maxFontSizeMultiplier={PLAFOND_TEXTE_DENSE} className="text-muted-foreground text-xs">
        {libelle}
      </Text>
      <Text
        maxFontSizeMultiplier={PLAFOND_TEXTE_DENSE}
        className="font-bold text-lg tabular-nums"
        numberOfLines={1}
      >
        {valeur}
      </Text>
    </View>
  );
}
