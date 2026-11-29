import { estCompteDemo } from "@better-lift/shared";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { BandeauDemo } from "@/components/shell/bandeau-demo";
import { CommandPalette } from "@/components/shell/command-palette";
import { SiteHeader } from "@/components/shell/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const Route = createFileRoute("/_app")({
  // Toutes les pages de l'application répondent aux quatre états.
  staticData: { etats: true },
  // Sans session, la connexion, qui ramènera ici.
  beforeLoad: ({ context, location }) => {
    if (!context.auth.session) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
  },
  component: AppLayout,
});

function AppLayout() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { auth } = Route.useRouteContext();
  const demo = estCompteDemo(auth.session?.user.email);
  return (
    <SidebarProvider>
      <AppSidebar />
      {/* La carte du contenu, plus claire que la barre dans les deux thèmes. */}
      <SidebarInset className="bg-card">
        <SiteHeader onSearch={() => setPaletteOpen(true)} />
        {demo && <BandeauDemo />}
        <div className="flex flex-1 flex-col">
          <Outlet />
        </div>
      </SidebarInset>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </SidebarProvider>
  );
}
