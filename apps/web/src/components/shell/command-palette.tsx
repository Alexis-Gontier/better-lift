import { LIBELLE_GROUPE } from "@better-lift/shared";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { History, ListChecks } from "lucide-react";
import { useEffect, useState } from "react";
import { ExerciseThumb } from "@/components/exercise-media";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useDebounce } from "@/hooks/use-debounce";
import { catalogueQuery } from "@/lib/catalogue";
import { formatDay } from "@/lib/format";
import { jourCivil } from "@/lib/locale";
import { routineCorrespond, routinesQuery } from "@/lib/routines";
import { seanceCorrespond, seancesQuery } from "@/lib/seances";

/** Au-delà, la liste déborde de la fenêtre : mieux vaut affiner la saisie. */
const MAX_ROUTINES = 6;
const MAX_EXERCICES = 6;
const MAX_SEANCES = 5;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean | ((open: boolean) => boolean)) => void;
};

/**
 * La recherche par nom : routines, exercices du catalogue, séances. Le filtrage de cmdk est
 * coupé (`shouldFilter={false}`) : les routines et les séances se filtrent ici, sans casse ni
 * accents comme sur leurs pages, et le catalogue côté serveur. Les séances cherchées sont celles
 * de la première page de l'historique, les trente plus récentes.
 *
 * L'état d'ouverture vit dans la mise en page : le bouton du header l'ouvre aussi.
 */
export function CommandPalette({ open, onOpenChange: setOpen }: Props) {
  const navigate = useNavigate();
  const [saisie, setSaisie] = useState("");
  const q = useDebounce(saisie, 250).trim();

  // Ctrl K (Cmd K sur Mac) ouvre la recherche, même sans bouton visible.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setOpen]);

  const routines = useQuery({ ...routinesQuery(), enabled: open });
  const seances = useInfiniteQuery({ ...seancesQuery(), enabled: open });
  // Une lettre ramènerait la moitié du catalogue.
  const chercheExercices = open && q.length >= 2;
  const exercices = useInfiniteQuery({ ...catalogueQuery({ q }), enabled: chercheExercices });

  const routinesTrouvees = (routines.data?.routines ?? [])
    .filter((r) => routineCorrespond(r, saisie))
    .slice(0, MAX_ROUTINES);
  const seancesTrouvees = (seances.data?.pages[0]?.seances ?? [])
    .filter((s) => seanceCorrespond(s, saisie))
    .slice(0, MAX_SEANCES);
  const exercicesTrouves = chercheExercices
    ? (exercices.data?.pages[0]?.exercices ?? []).slice(0, MAX_EXERCICES)
    : [];

  // La saisie qui attend son délai compte comme une recherche en cours : sans quoi « Aucun
  // résultat » clignoterait avant que le catalogue réponde.
  const enAttente = saisie.trim().length >= 2 && saisie.trim() !== q;
  const enCours =
    enAttente ||
    routines.isPending ||
    seances.isPending ||
    (chercheExercices && exercices.isFetching);
  const enErreur = routines.isError || seances.isError || (chercheExercices && exercices.isError);

  function fermer(nouveau: boolean) {
    setOpen(nouveau);
    if (!nouveau) setSaisie("");
  }

  /** Fermer d'abord : la page suivante reprend le focus. */
  function aller(naviguer: () => void) {
    fermer(false);
    naviguer();
  }

  return (
    <CommandDialog
      className="top-[15%] sm:max-w-2xl"
      open={open}
      onOpenChange={fermer}
      title="Recherche"
      description="Chercher une routine, un exercice ou une séance par son nom"
    >
      <Command shouldFilter={false}>
        <CommandInput
          value={saisie}
          onValueChange={setSaisie}
          placeholder="Rechercher une routine, un exercice, une séance…"
        />
        <CommandList className="max-h-[min(28rem,60vh)]">
          <CommandEmpty>
            {enCours
              ? "Recherche…"
              : enErreur
                ? "La recherche n'a pas pu aboutir. Réessayez."
                : "Aucun résultat."}
          </CommandEmpty>
          {routinesTrouvees.length > 0 && (
            <CommandGroup heading="Routines">
              {routinesTrouvees.map((r) => (
                <CommandItem
                  key={r.id}
                  value={`routine-${r.id}`}
                  onSelect={() =>
                    aller(() => navigate({ to: "/routines/$id", params: { id: r.id } }))
                  }
                >
                  <ListChecks />
                  <span className="min-w-0 flex-1 truncate">{r.nom}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {exercicesTrouves.length > 0 && (
            <CommandGroup heading="Exercices">
              {exercicesTrouves.map((e) => (
                <CommandItem
                  key={e.slug}
                  value={`exercice-${e.slug}`}
                  onSelect={() =>
                    aller(() => navigate({ to: "/exercises/$slug", params: { slug: e.slug } }))
                  }
                >
                  <ExerciseThumb name={e.nom} src={e.image} className="size-8" />
                  <span className="min-w-0 flex-1 truncate">{e.nom}</span>
                  <span className="shrink-0 text-muted-foreground text-xs">
                    {LIBELLE_GROUPE[e.groupe]}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {seancesTrouvees.length > 0 && (
            <CommandGroup heading={saisie.trim() ? "Séances" : "Séances récentes"}>
              {seancesTrouvees.map((s) => (
                <CommandItem
                  key={s.id}
                  value={`seance-${s.id}`}
                  onSelect={() =>
                    aller(() => navigate({ to: "/history/$id", params: { id: s.id } }))
                  }
                >
                  <History />
                  <span className="min-w-0 flex-1 truncate">{s.nom}</span>
                  <span className="shrink-0 text-muted-foreground text-xs">
                    {formatDay(jourCivil(s.debut))}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
