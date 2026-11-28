import {
  chargeInvalide,
  type ExerciceBrouillon,
  LIBELLE_TYPE_SERIE,
  type RoleRepos,
  repsInvalides,
  type SerieBrouillon,
  TYPES_SERIE,
} from "@better-lift/shared";
import { ArrowUpDown, Link2, Repeat, Timer, Trash2, Unlink2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import { BoutonAjouterSerie } from "@/components/exercice/bouton-ajouter-serie";
import { EnTeteExercice } from "@/components/exercice/en-tete-exercice";
import { EnTetesColonnes } from "@/components/exercice/en-tetes-colonnes";
import { Puce } from "@/components/exercice/puce";
import { etiquettes } from "@/components/seance/carte-exercice";
import { Feuille, type OptionFeuille } from "@/components/ui/feuille";
import { Icon } from "@/components/ui/icon";
import { useConfirmer } from "@/lib/confirmation";
import { CHOIX_REPOS, libelleRepos } from "@/lib/temps";
import { SYSTEME_UNITES } from "@/lib/unites";
import { LigneSerieEdition } from "./ligne-serie-edition";

type Feuilles = { quoi: "menu" } | { quoi: "repos" } | { quoi: "serie"; iS: number } | null;

/** Le repos en texte du brouillon : vide, le repos par défaut du compte ; « 0 », aucun. */
function texteRepos(repos: string): string {
  if (repos.trim() === "") return "Repos par défaut";
  const sec = Number(repos);
  return sec ? libelleRepos(sec) : "Sans repos";
}

/**
 * Un exercice de la routine en cours d'édition, sur le modèle de la séance : vignette, nom
 * et ⋮, la puce du repos, le tableau des séries. Ni coche, ni « précédent », ni note.
 */
export function CarteExerciceEdition({
  exercice,
  repos,
  peutLier,
  dernier,
  dansGroupe,
  onModifierSerie,
  onAjouterSerie,
  onRetirerSerie,
  onRepos,
  onReorganiser,
  onRemplacer,
  onRetirer,
  onLier,
  onDelier,
}: {
  exercice: ExerciceBrouillon;
  /** Masqué sur un membre non dernier d'un superset. */
  repos: RoleRepos;
  peutLier: boolean;
  dernier: boolean;
  dansGroupe: boolean;
  onModifierSerie: (iS: number, patch: Partial<SerieBrouillon>) => void;
  onAjouterSerie: () => void;
  onRetirerSerie: (iS: number) => void;
  onRepos: (repos: string) => void;
  onReorganiser: () => void;
  onRemplacer: () => void;
  onRetirer: () => void;
  onLier: () => void;
  onDelier: () => void;
}) {
  const [feuille, setFeuille] = useState<Feuilles>(null);
  const libelles = etiquettes(exercice.series);
  const confirmer = useConfirmer();

  const retirer = () =>
    confirmer({
      titre: `Retirer « ${exercice.nom} » ?`,
      message: "Ses séries seront perdues.",
      action: "Retirer l'exercice",
      icone: Trash2,
      onConfirmer: onRetirer,
    });

  const options: OptionFeuille[] =
    feuille?.quoi === "menu"
      ? [
          { libelle: "Réorganiser les exercices", icone: ArrowUpDown, onPress: onReorganiser },
          { libelle: "Remplacer l'exercice", icone: Repeat, onPress: onRemplacer },
          {
            libelle: "Superset avec le suivant",
            icone: Link2,
            ...(peutLier
              ? { onPress: onLier }
              : { inactive: dernier ? "dernier exercice" : "dans le groupe" }),
          },
          ...(dansGroupe
            ? [{ libelle: "Retirer du superset", icone: Unlink2, onPress: onDelier }]
            : []),
          { libelle: "Retirer l'exercice", icone: Trash2, danger: true, onPress: retirer },
        ]
      : feuille?.quoi === "repos"
        ? [
            {
              libelle: "Par défaut",
              choisie: exercice.repos.trim() === "",
              onPress: () => onRepos(""),
            },
            ...CHOIX_REPOS.map((sec) => ({
              libelle: sec === null ? "Désactivé" : libelleRepos(sec),
              choisie: exercice.repos.trim() !== "" && Number(exercice.repos) === (sec ?? 0),
              onPress: () => onRepos(String(sec ?? 0)),
            })),
          ]
        : feuille?.quoi === "serie"
          ? [
              ...TYPES_SERIE.map((type) => ({
                libelle: LIBELLE_TYPE_SERIE[type],
                choisie: exercice.series[feuille.iS]?.type === type,
                onPress: () => onModifierSerie(feuille.iS, { type }),
              })),
              {
                libelle: "Supprimer la série",
                icone: Trash2,
                danger: true,
                onPress: () => onRetirerSerie(feuille.iS),
              },
            ]
          : [];

  const titreFeuille =
    feuille?.quoi === "repos"
      ? "Repos après chaque série"
      : feuille?.quoi === "serie"
        ? `Série ${libelles[feuille.iS]}`
        : exercice.nom;

  const texte = texteRepos(exercice.repos);

  return (
    <View className="pb-8">
      <View className="gap-3">
        <EnTeteExercice
          nom={exercice.nom}
          image={exercice.image}
          onMenu={() => setFeuille({ quoi: "menu" })}
        />

        {repos === "masque" ? null : (
          <View className="flex-row">
            <Puce
              icone={Timer}
              texte={repos === "groupe" ? `Après le groupe · ${texte}` : texte}
              eteinte={exercice.repos.trim() === ""}
              onPress={() => setFeuille({ quoi: "repos" })}
              libelle={`${repos === "groupe" ? "Repos après le groupe" : "Repos"} : ${texte}`}
            />
          </View>
        )}

        <EnTetesColonnes precedent={false} coche={false} />

        {exercice.series.map((s, i) => (
          <Swipeable
            key={`${i}-${exercice.series.length}`}
            friction={2}
            rightThreshold={40}
            overshootRight={false}
            renderRightActions={() => (
              <Pressable
                onPress={() => onRetirerSerie(i)}
                accessibilityRole="button"
                accessibilityLabel={`Supprimer la série ${i + 1}`}
                className="ml-2 w-24 items-center justify-center rounded-lg bg-destructive active:opacity-80"
              >
                <Icon as={Trash2} className="size-5 text-white" />
              </Pressable>
            )}
          >
            <LigneSerieEdition
              numero={i + 1}
              etiquette={libelles[i] ?? String(i + 1)}
              secondaire={s.type !== "NORMALE"}
              serie={s}
              chargeInvalide={(t) => chargeInvalide(t, SYSTEME_UNITES)}
              repsInvalides={repsInvalides}
              onChange={(patch) => onModifierSerie(i, patch)}
              onEtiquette={() => setFeuille({ quoi: "serie", iS: i })}
            />
          </Swipeable>
        ))}

        <BoutonAjouterSerie onPress={onAjouterSerie} />

        <Feuille
          visible={feuille !== null}
          titre={titreFeuille}
          options={options}
          onFermer={() => setFeuille(null)}
        />
      </View>
    </View>
  );
}
