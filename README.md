<p align="center">
  <img src="apps/mobile/assets/logo.svg" width="96" height="96" alt="Logo de better-lift">
</p>

# better-lift

Tracker de musculation personnel, web et mobile, en français. Catalogue de 1 316 exercices,
routines série par série, séance guidée sur mobile avec notification de repos, historique,
records et page de chaque exercice.

En ligne : https://better-lift.vercel.app

## Essayer

- **Sans compte** : « Essayer la démo » sur l'écran de connexion, web ou mobile. La démo montre
  six semaines de séances ; elle est en lecture seule, rien de ce qu'on y change n'est gardé.
- **Sur Android** : télécharger l'APK de la
  [dernière version](https://github.com/Alexis-Gontier/better-lift/releases/latest/download/better-lift.apk)
  et l'installer (Android demande d'autoriser les sources inconnues).

## Prérequis

- Node ≥ 24 et pnpm ≥ 11.18
- Une base PostgreSQL (Neon, base `betterlift`)
- Pour le mobile : Android Studio (émulateur) et l'application **Expo Go**

## Démarrer

```
pnpm install
cp .env.example .env          # puis remplir les valeurs
pnpm db:migrate
pnpm db:seed                  # sème le catalogue
pnpm dev                      # API :3001, web :3000, Metro :8081
```

Il n'y a pas d'inscription : l'API refuse toute création de compte. Pour l'essayer, la démo
(`pnpm db:demo` crée son compte en base).

### Mobile sur émulateur

```
adb reverse tcp:8081 tcp:8081
adb reverse tcp:3001 tcp:3001
adb shell am start -a android.intent.action.VIEW -d "exp://127.0.0.1:8081" host.exp.exponent
```

## Structure

| Dossier | Rôle |
|---|---|
| `apps/web` | SPA Vite + React 19, TanStack Router, shadcn/ui |
| `apps/mobile` | Expo SDK 57, Expo Router |
| `apps/api` | Hono + Better Auth ; fonction Vercel en production |
| `packages/db` | Prisma 7 : schéma, migrations, catalogue |
| `packages/shared` | Zod et calculs purs, communs aux trois applications |
| `packages/api-client` | Client typé Hono RPC |

## Qualité

```
pnpm build && pnpm typecheck && pnpm test && pnpm lint && pnpm knip
```

La CI rejoue la même chaîne sur chaque PR ; `main` n'accepte que des PR fusionnées en squash.

## Documentation

- [Déploiement](docs/deploiement.md) — Vercel et APK EAS.
- [`CLAUDE.md`](CLAUDE.md) et [`.claude/rules/`](.claude/rules/) — consignes pour l'agent de code.

Les animations d'exercices appartiennent à © Gym visual et sont affichées depuis le dataset, sans
être copiées dans le dépôt.
