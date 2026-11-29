import { LIBELLE_ZONE, zonesTravaillees } from "@better-lift/shared";
import { cn } from "@/lib/utils";
import { DOS, FACE, type Partie } from "./body-map-traces";

/**
 * Silhouette face et dos, le dessin du mobile, le reste du corps — tête, mains, pieds
 * compris — au ton de la carte. Principaux à l'encre et secondaires en gris (des muscles du
 * catalogue, par `zonesTravaillees` comme sur le téléphone). Les couleurs sont des classes de
 * tokens : la silhouette suit le thème sans relire le DOM.
 */
export function BodyMap({ primary, secondary }: { primary: string[]; secondary?: string[] }) {
  const zones = zonesTravaillees([
    ...primary.map((m) => ({ musclePrincipal: m, musclesSecondaires: [] })),
    { musclePrincipal: "", musclesSecondaires: secondary ?? [] },
  ]);
  const teintes = new Map(
    zones.map((z) => [
      z.zone,
      z.niveau === "principal" ? "fill-foreground" : "fill-muted-foreground",
    ]),
  );
  const libelle = zones.length
    ? `Muscles travaillés : ${zones.map((z) => LIBELLE_ZONE[z.zone]).join(", ")}`
    : "Silhouette";

  return (
    <div className="flex justify-center gap-4" role="img" aria-label={libelle}>
      <Silhouette parties={FACE} viewBox="0 0 724 1448" teintes={teintes} />
      <Silhouette parties={DOS} viewBox="724 0 724 1448" teintes={teintes} />
    </div>
  );
}

function Silhouette({
  parties,
  viewBox,
  teintes,
}: {
  parties: readonly Partie[];
  viewBox: string;
  teintes: Map<string, string>;
}) {
  return (
    <svg viewBox={viewBox} className="h-auto w-full max-w-36" aria-hidden>
      {parties.map((p) => {
        return (
          <g key={p.slug} className={cn(teintes.get(p.slug) ?? "fill-(--body-map)")}>
            {p.d.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
