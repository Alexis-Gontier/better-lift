import "../env.js";

import { randomUUID } from "node:crypto";
import { prisma } from "@better-lift/db";
import { COMPTE_DEMO } from "@better-lift/shared";
import { hashPassword } from "better-auth/crypto";
import { ROUTINES_DEMO, SLUGS_DEMO, seancesDemo } from "./donnees.js";

/**
 * Crée ou remet à neuf le compte de démonstration, puis le remplit.
 *
 *     pnpm db:demo
 *
 * Il écrit dans la base de `DATABASE_URL` : sur la branche `dev` par défaut ;
 * en production seulement avec l'accord de l'auteur. Rejouable : il efface les
 * dossiers, routines et séances du compte avant de les recréer, et redate tout
 * par rapport au jour où il tourne. Il passe à côté de l'inscription (et donc de
 * `SIGNUP_ALLOWLIST`) : le compte n'est jamais créé par le formulaire.
 */

const ID_DEMO = "compte-demo";

async function main() {
  const exercices = await prisma.exercise.findMany({
    where: { slug: { in: SLUGS_DEMO } },
    select: { id: true, slug: true },
  });
  const idDe = new Map(exercices.map((e) => [e.slug, e.id]));
  const manquants = SLUGS_DEMO.filter((s) => !idDe.has(s));
  if (manquants.length > 0) {
    throw new Error(
      `Exercices absents du catalogue (lancer pnpm db:seed) : ${manquants.join(", ")}`,
    );
  }
  const exo = (slug: string) => idDe.get(slug) as string;

  const motDePasse = await hashPassword(COMPTE_DEMO.motDePasse);

  await prisma.$transaction(
    async (tx) => {
      const user = await tx.user.upsert({
        where: { email: COMPTE_DEMO.email },
        create: { id: ID_DEMO, email: COMPTE_DEMO.email, name: "Démo", emailVerified: true },
        update: { name: "Démo", emailVerified: true },
      });
      await tx.account.deleteMany({ where: { userId: user.id, providerId: "credential" } });
      await tx.account.create({
        data: {
          id: randomUUID(),
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: motDePasse,
        },
      });

      await tx.seance.deleteMany({ where: { userId: user.id } });
      await tx.routine.deleteMany({ where: { userId: user.id } });
      await tx.dossier.deleteMany({ where: { userId: user.id } });
      await tx.preferences.deleteMany({ where: { userId: user.id } });

      const dossiers = new Map<string, string>();
      for (const nom of new Set(ROUTINES_DEMO.flatMap((r) => (r.dossier ? [r.dossier] : [])))) {
        const d = await tx.dossier.create({
          data: { userId: user.id, nom, position: dossiers.size },
        });
        dossiers.set(nom, d.id);
      }

      const routines = new Map<string, string>();
      for (const [position, r] of ROUTINES_DEMO.entries()) {
        const routine = await tx.routine.create({
          data: {
            userId: user.id,
            nom: r.nom,
            position,
            dossierId: r.dossier ? dossiers.get(r.dossier) : null,
            exercices: {
              create: r.exercices.map((e, i) => ({
                exerciseId: exo(e.slug),
                position: i,
                reposSec: e.reposSec,
                series: {
                  create: Array.from({ length: e.series }, (_, s) => ({
                    position: s,
                    type: "NORMALE" as const,
                    repsCible: e.reps,
                    chargeCibleKg: e.depart,
                  })),
                },
              })),
            },
          },
        });
        routines.set(r.nom, routine.id);
      }

      for (const s of seancesDemo(new Date())) {
        await tx.seance.create({
          data: {
            id: randomUUID(),
            userId: user.id,
            routineId: routines.get(s.routine) ?? null,
            nom: s.routine,
            debut: new Date(s.debut),
            fin: new Date(s.fin),
            exercices: {
              create: s.exercices.map((e, i) => ({
                exerciseId: exo(e.slug),
                position: i,
                reposSec: e.reposSec,
                series: {
                  create: e.series.map((serie, p) => ({
                    position: p,
                    type: serie.type,
                    reps: serie.reps,
                    chargeKg: serie.chargeKg,
                    faite: true,
                  })),
                },
              })),
            },
          },
        });
      }
    },
    { timeout: 60_000 },
  );

  console.log(`Compte de démonstration prêt : ${COMPTE_DEMO.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
