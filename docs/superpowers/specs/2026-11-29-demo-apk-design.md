# Démo publique en lecture seule et APK en release

## Pourquoi

L'inscription reste privée (`SIGNUP_ALLOWLIST`). Quelqu'un qui arrive par le dépôt doit pourtant
pouvoir voir l'app tourner sans compte, et installer l'APK sans passer par l'auteur.

## Objectifs

- Un bouton « Essayer la démo » sur la connexion web et mobile, qui ouvre un compte démo rempli.
- Le compte démo ne peut rien écrire : ni données, ni mot de passe, ni nom, ni e-mail, ni suppression.
- Un bandeau « Démo : lecture seule » sur web et mobile tant qu'on y est connecté.
- Sur mobile, la séance se lance et se joue ; « Terminer » ne l'envoie pas.
- L'APK Android téléchargeable depuis une release GitHub, lien dans le README.

Hors champ : landing (abandonnée), inscription ouverte, vérification d'e-mail, prise en main.
Échec même si ça marche : un visiteur de la démo qui peut modifier ou bloquer la démo des autres.

## Approches

1. **Compte reconnu par son e-mail (retenue).** Une constante `COMPTE_DEMO` dans `shared` (e-mail +
   mot de passe publics). L'API compare l'e-mail de la session. Aucune migration.
2. Un champ `role` sur `User`. Plus propre si d'autres rôles viennent, mais une migration et un
   `additionalFields` Better Auth pour un seul compte.
3. Une session démo sans compte (données en mémoire côté client). Deux chemins de lecture à
   maintenir : écarté.

## Conception

**Contrat (`packages/shared/src/demo.ts`)** : `COMPTE_DEMO = { email: "demo@better-lift.local",
motDePasse: … }`, `estCompteDemo(email)`, `MESSAGE_DEMO = "La démo est en lecture seule."`.
Le mot de passe est public : la protection est la lecture seule, pas le secret.

**API**
- `exigerSession` lit aussi l'e-mail ; pour le compte démo, toute méthode autre que GET/HEAD
  répond **403** `{ erreur: MESSAGE_DEMO }` avant la route. Un seul endroit, donc toute route
  future est couverte.
- Better Auth, `hooks.before` : pour une session démo, refus des chemins de compte
  (`/change-password`, `/update-user`, `/change-email`, `/delete-user`, `/revoke-session`,
  `/revoke-sessions`, `/revoke-other-sessions`). `/sign-out` reste permis.
- La limite de connexion (5/60 s par IP) reste ; elle vaut aussi pour la démo.

**Données (`packages/db/prisma/demo.ts`, `pnpm db:demo`)** : crée ou réinitialise le compte démo
(hash `hashPassword`, compte `credential`), puis efface et recrée ses dossiers, routines et
environ six semaines de séances aux charges qui progressent, **datées par rapport au jour où le
script tourne**, découpées dans le fuseau de Paris. Rejouable. Le lancer en production demande
l'accord de l'utilisateur ; les dates vieillissent, on le relance de temps en temps.

**Web** : bouton secondaire « Essayer la démo » sous le formulaire de connexion ; bandeau dans
`_app.tsx` au-dessus de l'en-tête quand `estCompteDemo(session.user.email)`. Les écritures
refusées affichent déjà `{ erreur }`.

**Mobile** : même bouton sur `connexion.tsx` ; bandeau dans `(connecte)/_layout.tsx`. Dans
`terminer`, pour le compte démo : le brouillon est effacé, rien n'entre dans la file d'envoi ;
l'écran de fin dit que la démo n'enregistre rien.

**APK** : build EAS `preview` (canal `preview`, mêmes mises à jour que le téléphone de l'auteur),
puis `gh release create v0.3.0` avec l'APK en pièce jointe, et le lien dans le README.
Le build et la release sont publics : lancés avec l'accord de l'utilisateur.

## Laissé au constructeur

Le contenu exact des routines de démo, le texte du bandeau, l'emplacement fin des boutons.
