import type { SerieBrouillon } from "@better-lift/shared";
import { useRef, useState } from "react";
import { Pressable, type TextInput, View } from "react-native";
import { CaseNombre } from "@/components/exercice/case-nombre";
import { PLAFOND_TEXTE_DENSE } from "@/components/seance/texte-dense";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/**
 * Une série de la routine : étiquette · kg · reps. Ni coche ni « précédent » : on prépare,
 * on ne fait pas. Les cases gardent le texte tel que tapé (« 82, » attend son 5) ; une case
 * illisible ne se borde de rouge qu'à la sortie, jamais pendant la frappe.
 */
export function LigneSerieEdition({
  numero,
  etiquette,
  secondaire,
  serie,
  chargeInvalide,
  repsInvalides,
  onChange,
  onEtiquette,
}: {
  numero: number;
  /** « 1 », « É », « D »… */
  etiquette: string;
  /** Une série hors des normales : étiquette en retrait. */
  secondaire: boolean;
  serie: SerieBrouillon;
  chargeInvalide: (texte: string) => boolean;
  repsInvalides: (texte: string) => boolean;
  onChange: (patch: { charge?: string; reps?: string }) => void;
  /** L'appui sur l'étiquette : type de série, suppression. */
  onEtiquette: () => void;
}) {
  return (
    <View className="min-h-13 flex-row items-center gap-2 bg-background px-1">
      <Pressable
        onPress={onEtiquette}
        hitSlop={6}
        className="h-10 w-10 items-center justify-center"
        accessibilityRole="button"
        accessibilityLabel={`Série ${numero} : type ou suppression`}
      >
        <Text
          maxFontSizeMultiplier={PLAFOND_TEXTE_DENSE}
          className={cn("font-bold tabular-nums", secondaire && "text-muted-foreground")}
        >
          {etiquette}
        </Text>
      </Pressable>
      <CaseEdition
        libelle={`Série ${numero}, charge`}
        valeur={serie.charge}
        invalide={chargeInvalide}
        clavier="decimal-pad"
        onChange={(charge) => onChange({ charge })}
      />
      <CaseEdition
        libelle={`Série ${numero}, répétitions`}
        valeur={serie.reps}
        invalide={repsInvalides}
        clavier="number-pad"
        onChange={(reps) => onChange({ reps })}
      />
    </View>
  );
}

/** Une case contrôlée sur le texte du brouillon ; jugée à la sortie seulement. */
function CaseEdition({
  libelle,
  valeur,
  invalide,
  clavier,
  onChange,
}: {
  libelle: string;
  valeur: string;
  invalide: (texte: string) => boolean;
  clavier: "decimal-pad" | "number-pad";
  onChange: (texte: string) => void;
}) {
  const champ = useRef<TextInput>(null);
  const [actif, setActif] = useState(false);
  // Remise à faux au focus : le rouge d'une saisie reprise ne revient qu'à la sortie.
  const [touchee, setTouchee] = useState(false);
  return (
    <CaseNombre
      champ={champ}
      actif={actif}
      invalide={touchee && !actif && invalide(valeur)}
      value={valeur}
      placeholder="—"
      onFocus={() => {
        setActif(true);
        setTouchee(false);
      }}
      onChangeText={onChange}
      onEndEditing={() => {
        setActif(false);
        setTouchee(true);
      }}
      keyboardType={clavier}
      accessibilityLabel={libelle}
    />
  );
}
