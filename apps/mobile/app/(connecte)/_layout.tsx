import { estCompteDemo } from "@better-lift/shared";
import { Redirect, Slot, useNavigation, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BandeauDemo } from "@/components/bandeau-demo";
import { BandeauSeance } from "@/components/bandeau-seance";
import { PreparerHorsLigne } from "@/components/preparer-hors-ligne";
import { authClient } from "@/lib/auth-client";
import { useSeance } from "@/lib/seance";

// Une fois par démarrage de l'application, pas à chaque retour sur l'accueil :
// replier la séance pour aller aux routines doit y rester.
let repriseFaite = false;

/**
 * L'application rouverte pendant une séance revient sur la séance, pas
 * sur les routines : en salle, c'est l'écran qu'on cherche. Le retour mène à l'accueil.
 *
 * Sans flash des onglets : la séance s'ouvre sans animation, et un fond
 * uni couvre les onglets jusqu'à ce qu'on y revienne — le disque se lit après
 * leur premier rendu, et ils se voyaient le temps que la séance se dessine.
 */
function RepriseAuDemarrage() {
  const router = useRouter();
  const navigation = useNavigation();
  const { pret, seance } = useSeance();
  const [devant, setDevant] = useState(repriseFaite);
  // Lue au moment où le disque est prêt, pas suivie : la séance change à chaque
  // saisie, et relancer l'effet retirerait l'écouteur avant qu'il ne serve.
  const enCours = useRef(seance);
  enCours.current = seance;

  useEffect(() => {
    if (!pret || repriseFaite) return;
    repriseFaite = true;
    if (!enCours.current) return setDevant(true);
    // Le voile reste SOUS la séance tant qu'elle est devant : `blur` part avant
    // qu'elle ne soit dessinée, et les onglets se voyaient dans l'intervalle. Il
    // part au retour sur les onglets.
    const retour = navigation.addListener("focus", () => setDevant(true));
    // Si la séance ne s'ouvre pas (navigation refusée), le voile ne reste pas.
    let partie = false;
    const depart = navigation.addListener("blur", () => {
      partie = true;
    });
    const secours = setTimeout(() => {
      if (!partie) setDevant(true);
    }, 1500);
    router.push("/seance?reprise=1");
    return () => {
      retour();
      depart();
      clearTimeout(secours);
    };
  }, [pret, router, navigation]);

  return devant ? null : <View className="absolute inset-0 bg-background" />;
}

/**
 * La garde de session : l'accueil exige un compte, et un seul endroit le vérifie. Une seule
 * page, les routines ; l'historique et les réglages s'ouvrent de son en-tête. La séance et ses
 * modales vivent sur la pile racine, par-dessus ; la séance en cours se replie en bandeau en bas.
 */
export default function Connecte() {
  const { data: session, isPending, error } = authClient.useSession();
  // Un cookie de session est-il gardé sur le téléphone ? `null` tant que le
  // stockage sécurisé n'a pas répondu.
  const [cookieGarde, setCookieGarde] = useState<boolean | null>(null);
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    void authClient.getCookie().then((c) => setCookieGarde(Boolean(c)));
  }, []);

  // Moins d'une seconde en général : rien plutôt qu'un squelette qui clignote (NN/g).
  if (isPending || (error && cookieGarde === null)) {
    return <View className="flex-1 bg-background" />;
  }
  // Une erreur de lecture (hors ligne) ne renvoie pas à la connexion
  // QUAND un cookie de session est gardé sur le téléphone : la séance en cours
  // doit rester joignable en salle. Sans cookie, il n'y a jamais eu de compte
  // ici — une installation neuve ouverte hors ligne va à la connexion.
  if (!session && !(error && cookieGarde)) return <Redirect href="/connexion" />;

  return (
    <>
      {/* Hors ligne : remplir le cache tant qu'il y a du réseau. */}
      <PreparerHorsLigne />
      <View className="flex-1 bg-background">
        <Slot />
        {/* Le mini-lecteur de Spotify : la séance en cours, au ras du bas. */}
        <View style={{ paddingBottom: bottom }}>
          {/* En bas plutôt qu'en haut : chaque écran gère déjà sa marge haute. */}
          {estCompteDemo(session?.user.email) ? <BandeauDemo /> : null}
          <BandeauSeance />
        </View>
      </View>
      {/* Après l'accueil : son voile passe devant lui. */}
      <RepriseAuDemarrage />
    </>
  );
}
