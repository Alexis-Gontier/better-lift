import { COMPTE_DEMO } from "@better-lift/shared";
import { useRouter } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";
import { useRef, useState } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, type TextInput, View } from "react-native";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Ecran } from "@/components/ui/ecran";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Text } from "@/components/ui/text";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

// La création de compte reste sur le web : ici, on ne fait qu'entrer.
type GenreRefus = "identifiants" | "reseau" | "demo";

const MESSAGES: Record<GenreRefus, string> = {
  identifiants: "Adresse ou mot de passe incorrect.",
  reseau: "Le serveur ne répond pas. Vérifie ta connexion, puis réessaie.",
  demo: "La démo n'a pas pu s'ouvrir. Réessaie dans un instant.",
};

/**
 * Le logo et le nom, le formulaire en bas : le bouton
 * tombe sous le pouce, et le clavier remonte le tout plutôt que de le recouvrir.
 */
export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [visible, setVisible] = useState(false);
  const [refus, setRefus] = useState<GenreRefus | null>(null);
  const [enCours, setEnCours] = useState<"compte" | "demo" | null>(null);
  const champMotDePasse = useRef<TextInput>(null);
  const { refetch: relireSession } = authClient.useSession();

  async function entrer(qui: "compte" | "demo") {
    setEnCours(qui);
    setRefus(null);
    const identifiants =
      qui === "demo"
        ? { email: COMPTE_DEMO.email, password: COMPTE_DEMO.motDePasse }
        : { email, password: motDePasse };
    try {
      const { error } = await authClient.signIn.email(identifiants);
      if (error) {
        setRefus(qui === "demo" ? "demo" : "identifiants");
        return;
      }
      // La session se relit AVANT de quitter l'écran : sinon la garde la lit
      // encore absente et renvoie ici, sur un formulaire vide.
      await relireSession();
      router.replace("/");
    } catch {
      setRefus("reseau");
    } finally {
      setEnCours(null);
    }
  }

  const invalide = refus === "identifiants";

  return (
    <Ecran className="flex-1 bg-background">
      <KeyboardAvoidingView className="flex-1" behavior="padding">
        <ScrollView
          contentContainerClassName="grow justify-end gap-6 p-6"
          keyboardShouldPersistTaps="handled"
        >
          {/* Le logo occupe le haut, que le formulaire laisse libre ; le clavier le resserre. */}
          <View className="flex-1 items-center justify-center gap-3 py-6">
            <Logo taille={88} />
            <Text className="font-bold text-2xl tracking-tight">Better-Lift</Text>
          </View>
          <View className="gap-1">
            <Text className="font-bold text-3xl tracking-tight" accessibilityRole="header">
              Connexion
            </Text>
            <Text className="text-base text-muted-foreground">
              Pas de compte ? Il se crée depuis le web.
            </Text>
          </View>
          <View className="gap-2">
            <Label nativeID="libelle-email" className="font-semibold">
              Adresse e-mail
            </Label>
            <Input
              aria-labelledby="libelle-email"
              className={cn("h-14 rounded-xl px-4 text-base", invalide && "border-destructive")}
              placeholder="toi@exemple.fr"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              // Le clavier enchaîne sur le mot de passe.
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => champMotDePasse.current?.focus()}
              value={email}
              onChangeText={setEmail}
            />
          </View>
          <View className="gap-2">
            <Label nativeID="libelle-mdp" className="font-semibold">
              Mot de passe
            </Label>
            <View>
              <Input
                ref={champMotDePasse}
                aria-labelledby="libelle-mdp"
                className={cn(
                  "h-14 rounded-xl pr-14 pl-4 text-base",
                  invalide && "border-destructive",
                )}
                autoCapitalize="none"
                autoComplete="current-password"
                secureTextEntry={!visible}
                returnKeyType="go"
                value={motDePasse}
                onChangeText={setMotDePasse}
                onSubmitEditing={() => entrer("compte")}
              />
              <Pressable
                onPress={() => setVisible((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel={
                  visible ? "Masquer le mot de passe" : "Afficher le mot de passe"
                }
                accessibilityState={{ selected: visible }}
                className="absolute top-0 right-0 bottom-0 w-14 items-center justify-center active:opacity-60"
              >
                <Icon as={visible ? EyeOff : Eye} className="size-5 text-muted-foreground" />
              </Pressable>
            </View>
            {refus ? (
              <Text className="text-destructive text-sm" accessibilityRole="alert">
                {MESSAGES[refus]}
              </Text>
            ) : null}
          </View>
          <View className="gap-3">
            <Button
              className="h-14 rounded-full"
              onPress={() => entrer("compte")}
              disabled={enCours !== null}
            >
              <Text className="font-semibold text-base">
                {enCours === "compte" ? "Connexion…" : "Se connecter"}
              </Text>
            </Button>
            {/* Le compte de démonstration, en lecture seule : voir avant de s'inscrire. */}
            <Button
              variant="outline"
              className="h-14 rounded-full"
              onPress={() => entrer("demo")}
              disabled={enCours !== null}
            >
              <Text className="font-semibold text-base">
                {enCours === "demo" ? "Ouverture de la démo…" : "Essayer la démo"}
              </Text>
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Ecran>
  );
}
