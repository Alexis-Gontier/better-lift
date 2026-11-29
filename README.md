<p align="center">
  <img src="apps/mobile/assets/logo.svg" width="96" height="96" alt="Logo de better-lift">
</p>

<h1 align="center">better-lift</h1>

<p align="center">
  Tracker de musculation personnel, en français : le web pour préparer et relire,
  le téléphone pour la salle.
</p>

<p align="center">
  <a href="https://better-lift.vercel.app"><strong>Ouvrir l'app web</strong></a>
  ·
  <a href="https://github.com/Alexis-Gontier/better-lift/releases/latest/download/better-lift.apk"><strong>Télécharger l'APK Android</strong></a>
</p>

<p align="center">
  <img src="docs/captures/mobile-routines.png" width="240" alt="Les routines sur mobile, rangées par dossier">
  <img src="docs/captures/mobile-seance.png" width="240" alt="Une séance en cours : séries à cocher, charge précédente et minuteur de repos">
  <img src="docs/captures/mobile-historique.png" width="240" alt="L'historique des séances sur mobile">
</p>

## Ce qu'il fait

- **Routines** série par série, rangées en dossiers, avec repos par exercice et supersets.
- **Séance guidée** sur le téléphone : la charge de la dernière fois en regard de chaque série,
  un minuteur de repos qui part à la coche, et une saisie qui tient sans réseau.
- **Historique** de chaque séance, comparée à la précédente, avec ses records.
- **Fiche de chaque exercice** : progression de la meilleure charge et du 1RM estimé, toutes les
  séances où il apparaît.
- **Catalogue** de 1 316 exercices, nommés en français et animés.

![Une routine sur le web : ses exercices, leurs séries et leur repos](docs/captures/web-routine.png)

![Une séance relue sur le web, série par série face à la précédente](docs/captures/web-historique.png)

![La fiche d'un exercice : courbe de progression et historique](docs/captures/web-exercice.png)

## Essayer

Il n'y a pas d'inscription : l'app sert à son auteur. Pour la voir, **« Essayer la démo »** sur
l'écran de connexion, sur le web ou dans l'APK. La démo montre six semaines de séances ; elle est
en lecture seule, rien de ce qu'on y change n'est gardé.

L'APK s'installe à la main : l'ouvrir depuis le téléphone, Android demande d'autoriser les
sources inconnues.

## Développer

Prérequis : Node ≥ 24, pnpm ≥ 11.18, une base PostgreSQL (Neon, base `betterlift`) ; pour le
mobile, Android Studio (émulateur) et l'application **Expo Go**.

```
pnpm install
cp .env.example .env          # puis remplir les valeurs
pnpm db:migrate
pnpm db:seed                  # sème le catalogue
pnpm db:demo                  # crée le compte de démonstration
pnpm dev                      # API :3001, web :3000, Metro :8081
```

L'API refuse toute création de compte : un compte s'écrit en base, comme celui de la démo.

Mobile sur émulateur :

```
adb reverse tcp:8081 tcp:8081
adb reverse tcp:3001 tcp:3001
adb shell am start -a android.intent.action.VIEW -d "exp://127.0.0.1:8081" host.exp.exponent
```

### Structure

| Dossier | Rôle |
|---|---|
| `apps/web` | SPA Vite + React 19, TanStack Router, shadcn/ui |
| `apps/mobile` | Expo SDK 57, Expo Router |
| `apps/api` | Hono + Better Auth ; fonction Vercel en production |
| `packages/db` | Prisma 7 : schéma, migrations, catalogue |
| `packages/shared` | Zod et calculs purs, communs aux trois applications |
| `packages/api-client` | Client typé Hono RPC |

### Qualité

```
pnpm build && pnpm typecheck && pnpm test && pnpm lint && pnpm knip
```

La CI rejoue la même chaîne sur chaque PR ; `main` n'accepte que des PR fusionnées en squash.

### Documentation

- [Déploiement](docs/deploiement.md) : Vercel, APK EAS, remise à neuf de la démo.
- [`CLAUDE.md`](CLAUDE.md) et [`.claude/rules/`](.claude/rules/) : consignes pour l'agent de code.

Les animations d'exercices appartiennent à © Gym visual et sont affichées depuis le dataset, sans
être copiées dans le dépôt.
