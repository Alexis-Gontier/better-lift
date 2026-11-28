import {
  bilanSeance,
  type ElementFile,
  formaterCharge,
  formatHeure,
  formatJourSemaine,
  type IconeRoutine,
  type SeanceFil,
} from "@better-lift/shared";
import { Image } from "expo-image";
import { CloudUpload, Dumbbell, Trophy } from "lucide-react-native";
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
    // Pas d'aperçu avant l'envoi : le serveur le calcule.
    apercu: [],
  };
}

// Au-delà, « + N exercices » : la carte reste un aperçu, le détail vit dans la séance.
const EXERCICES_VISIBLES = 3;

/**
 * Une séance de l'historique en carte d'activité, à la Strava : la tuile de sa routine, son
 * nom et ses records, le jour et l'heure ; puis durée, volume et séries ; puis ses premiers
 * exercices avec leur meilleure série. Une séance encore dans la file d'envoi ne s'ouvre pas :
 * le serveur ne la connaît pas encore.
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
  const reste = seance.nbExercices - Math.min(seance.apercu.length, EXERCICES_VISIBLES);
  return (
    <Pressable
      onPress={onOuvrir}
      disabled={!onOuvrir}
      accessibilityRole={onOuvrir ? "button" : undefined}
      accessibilityHint={onOuvrir ? "Ouvre la séance" : undefined}
      className="gap-4 border-border border-b py-5 active:opacity-60"
    >
      <View className="flex-row items-center gap-3">
        <View className="size-12 items-center justify-center rounded-xl bg-secondary">
          <Icon as={dessinIcone(icone)} className="size-6 text-foreground" />
        </View>
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-2">
            <Text className="shrink font-bold text-lg" numberOfLines={1}>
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
              : `${majuscule(formatJourSemaine(seance.debut, FUSEAU))} · ${formatHeure(seance.debut, FUSEAU)}`}
          </Text>
        </View>
        {enAttente ? <Icon as={CloudUpload} className="size-5 text-muted-foreground" /> : null}
      </View>
      <View className="flex-row gap-8">
        <Chiffre libelle="Durée" valeur={libelleMinutes(seance.debut, seance.fin)} />
        <Chiffre
          libelle="Volume"
          valeur={formaterCharge(Math.round(seance.volumeKg), SYSTEME_UNITES)}
        />
        <Chiffre libelle="Séries" valeur={String(seance.seriesFaites)} />
      </View>
      {seance.apercu.length > 0 ? (
        <View className="gap-2.5">
          {seance.apercu.slice(0, EXERCICES_VISIBLES).map((e) => (
            <View key={e.slug} className="flex-row items-center gap-3">
              {e.image ? (
                // Fond blanc : les images du catalogue sont détourées sur blanc.
                <View className="size-10 overflow-hidden rounded-md bg-white">
                  <Image
                    source={{ uri: e.image }}
                    style={{ width: 40, height: 40 }}
                    contentFit="cover"
                    cachePolicy="disk"
                    autoplay={false}
                  />
                </View>
              ) : (
                <View className="size-10 items-center justify-center rounded-md bg-secondary">
                  <Icon as={Dumbbell} className="size-5 text-muted-foreground" />
                </View>
              )}
              <View className="flex-1">
                <Text className="text-base" numberOfLines={1}>
                  {e.nom}
                </Text>
                <Text className="text-muted-foreground text-sm tabular-nums" numberOfLines={1}>
                  {e.nbSeries === 0
                    ? "Non fait"
                    : [pluriel(e.nbSeries, "série"), meilleure(e.meilleure)]
                        .filter(Boolean)
                        .join(" · ")}
                </Text>
              </View>
            </View>
          ))}
          {reste > 0 ? (
            <Text className="text-muted-foreground text-sm">+ {pluriel(reste, "exercice")}</Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

/** « 80 kg × 8 », « 12 rép. » au poids du corps ; rien sans série qui compte. */
const meilleure = (m: SeanceFil["apercu"][number]["meilleure"]) =>
  m === null
    ? null
    : m.chargeKg === null
      ? `${m.reps} rép.`
      : `${formaterCharge(m.chargeKg, SYSTEME_UNITES)} × ${m.reps}`;

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View className="gap-0.5">
      <Text className="text-muted-foreground text-xs">{libelle}</Text>
      <Text className="font-semibold text-base tabular-nums">{valeur}</Text>
    </View>
  );
}
