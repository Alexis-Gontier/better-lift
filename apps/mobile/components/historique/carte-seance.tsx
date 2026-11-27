import {
  bilanSeance,
  type ElementFile,
  formaterCharge,
  formatJourSemaine,
  type IconeRoutine,
  type SeanceFil,
} from "@better-lift/shared";
import { ChevronRight, CloudUpload, Trophy } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { FUSEAU } from "@/lib/fuseau";
import { dessinIcone } from "@/lib/icones-routine";
import { libelleMinutes } from "@/lib/temps";
import { SYSTEME_UNITES } from "@/lib/unites";

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Une séance terminée qui attend dans la file d'envoi, à la forme d'une séance du serveur :
 * la carte la montre en tête de l'historique avant qu'elle n'y arrive.
 */
export function filEnAttente(e: ElementFile): SeanceFil {
  const { seriesFaites, volumeKg } = bilanSeance(e.seance);
  return {
    id: e.seance.id,
    nom: e.seance.nom,
    routineId: e.seance.routineId,
    debut: e.seance.debut,
    fin: e.fin,
    seriesFaites,
    volumeKg,
    // Les records se jugent contre l'historique du serveur : pas avant l'envoi.
    nbRecords: 0,
    nbExercices: e.seance.exercices.length,
    // La carte ne montre pas les exercices.
    apercu: [],
  };
}

/**
 * Une séance de l'historique, en ligne comme une routine : la tuile de sa routine, son nom
 * et ses records (trophée du bleu record), le jour et la durée, le volume à droite. Une
 * séance encore dans la file d'envoi ne s'ouvre pas : le serveur ne la connaît pas encore.
 */
export function CarteSeance({
  seance,
  icone,
  enAttente = false,
  onOuvrir,
}: {
  seance: SeanceFil;
  /** L'icône de la routine d'origine ; une séance vide prend l'haltère. */
  icone?: IconeRoutine | null;
  enAttente?: boolean;
  onOuvrir?: () => void;
}) {
  return (
    <Pressable
      onPress={onOuvrir}
      disabled={!onOuvrir}
      accessibilityRole={onOuvrir ? "button" : undefined}
      accessibilityHint={onOuvrir ? "Ouvre la séance" : undefined}
      className="min-h-18 flex-row items-center gap-4 py-2 active:opacity-60"
    >
      <View className="size-14 items-center justify-center rounded-xl bg-secondary">
        <Icon as={dessinIcone(icone)} className="size-7 text-foreground" />
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Text className="shrink font-bold text-base" numberOfLines={1}>
            {seance.nom}
          </Text>
          {seance.nbRecords > 0 ? (
            <View
              className="flex-row items-center gap-1"
              accessibilityLabel={pluriel(seance.nbRecords, "record")}
            >
              <Icon as={Trophy} className="size-4 text-record" />
              <Text className="font-semibold text-record text-sm tabular-nums">
                {seance.nbRecords}
              </Text>
            </View>
          ) : null}
        </View>
        <Text className="text-muted-foreground text-sm" numberOfLines={1}>
          {enAttente
            ? "En attente d'envoi"
            : `${majuscule(formatJourSemaine(seance.debut, FUSEAU))} · ${libelleMinutes(seance.debut, seance.fin)}`}
        </Text>
      </View>
      <Text className="text-muted-foreground text-sm tabular-nums">
        {formaterCharge(Math.round(seance.volumeKg), SYSTEME_UNITES)}
      </Text>
      <Icon as={enAttente ? CloudUpload : ChevronRight} className="size-5 text-muted-foreground" />
    </Pressable>
  );
}
