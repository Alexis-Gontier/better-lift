import { createFileRoute, redirect } from "@tanstack/react-router";

// Pas de tableau de bord : l'app s'ouvre sur les routines, comme le mobile.
export const Route = createFileRoute("/_app/")({
  beforeLoad: () => {
    throw redirect({ to: "/routines" });
  },
});
