import { COMPTE_DEMO } from "@better-lift/shared";
import { useRouter, useSearch } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient, chargerSession, cibleApresConnexion } from "@/lib/auth";
import {
  AUTH_CONTROL,
  AuthCard,
  AuthLink,
  PasswordInput,
  SubmitButton,
  useEnvoi,
} from "./auth-card";
import { messageAuth } from "./messages";

/**
 * Connexion par `signIn.email`. Better Auth ne dit pas lequel des deux est faux : le message
 * non plus. La limite de tentatives (table `rateLimit`) rend le même échec.
 */
export function LoginForm() {
  const router = useRouter();
  const { redirect } = useSearch({ from: "/_auth/login" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const entrer = async () => {
    // Relire puis invalider : la garde de `_app` doit voir la nouvelle session.
    await chargerSession();
    await router.invalidate();
    await router.navigate({ to: cibleApresConnexion(redirect) });
  };
  const { submit, pending, erreur } = useEnvoi(
    async () => {
      const { error } = await authClient.signIn.email({ email, password });
      return error ? messageAuth("connexion", error.code, error.status ?? 0) : null;
    },
    entrer,
    "E-mail ou mot de passe incorrect.",
  );
  // La démo : un compte public en lecture seule, ouvert avec ses identifiants publics.
  const demo = useEnvoi(
    async () => {
      const { error } = await authClient.signIn.email({
        email: COMPTE_DEMO.email,
        password: COMPTE_DEMO.motDePasse,
      });
      return error ? "La démo n'a pas pu s'ouvrir. Réessayez dans un instant." : null;
    },
    entrer,
    "La démo n'a pas pu s'ouvrir. Réessayez dans un instant.",
  );
  return (
    <AuthCard
      title="Connexion"
      description="Entrez votre e-mail et votre mot de passe."
      error={erreur ?? demo.erreur}
      footer={
        <>
          Pas encore de compte ? <AuthLink to="/register">Créer un compte</AuthLink>
        </>
      }
    >
      <form onSubmit={submit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">E-mail</FieldLabel>
            <Input
              className={AUTH_CONTROL}
              id="email"
              type="email"
              autoComplete="email"
              placeholder="vous@exemple.fr"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field>
            {/* Pas de « Mot de passe oublié ? » : l'API n'envoie aucun e-mail. */}
            <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <SubmitButton
            pending={pending}
            disabled={email === "" || password === ""}
            pendingLabel="Connexion…"
          >
            Se connecter
          </SubmitButton>
        </FieldGroup>
      </form>
      <form onSubmit={demo.submit} className="mt-2 grid gap-6">
        <FieldSeparator>ou</FieldSeparator>
        <Button
          type="submit"
          variant="outline"
          className={`${AUTH_CONTROL} w-full`}
          disabled={demo.pending || pending}
        >
          {demo.pending && <Loader2 className="animate-spin" />}
          {demo.pending ? "Ouverture de la démo…" : "Essayer la démo"}
        </Button>
      </form>
    </AuthCard>
  );
}
