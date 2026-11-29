import { Link, useLocation } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { Brand } from "@/components/brand";
import { Logo } from "@/components/logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { NAV_GROUPS } from "./nav";
import { NavUser } from "./nav-user";

/** L'entrée est active sur sa page et ses sous-pages. */
function isActive(to: string, pathname: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}

// Gris par défaut, la couleur du texte sur la page courante ; même graisse dans les deux cas.
const LIEN =
  "font-normal text-muted-foreground data-active:font-normal data-active:text-foreground";

/**
 * La barre, en variante « inset » : le contenu est posé à côté, dans une carte arrondie. En tête
 * la marque, puis les pages en groupes titrés ; en pied les Paramètres et le compte. Repliée, il
 * ne reste que les icônes.
 */
export function AppSidebar() {
  const { pathname } = useLocation();
  return (
    <Sidebar variant="inset" collapsible="icon">
      {/* Le symbole et le nom, sur la hauteur du header. Le symbole (20 px) est centré
          sur la colonne des icônes du menu, le nom commence au même x que leurs libellés ;
          repliée, la barre ne laisse que le symbole. Le nom n'est pas masqué mais rogné, pour
          suivre la largeur pendant l'animation ; repliée, la largeur s'arrête au symbole (la
          marge de la variante inset en laisserait voir la première lettre). */}
      <SidebarHeader className="h-12 justify-center">
        <Link
          to="/routines"
          aria-label="Better-Lift, routines"
          className="flex items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-md px-1.5 outline-hidden ring-sidebar-ring focus-visible:ring-2 group-data-[collapsible=icon]:w-8"
        >
          <Logo className="size-5" />
          <Brand />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {NAV_GROUPS.map((groupe) => (
          <SidebarGroup key={groupe.titre}>
            <SidebarGroupLabel>{groupe.titre}</SidebarGroupLabel>
            <SidebarMenu>
              {groupe.items.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={isActive(item.to, pathname)}
                    className={LIEN}
                  >
                    <Link to={item.to}>
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Paramètres"
              isActive={isActive("/settings", pathname)}
              className={LIEN}
            >
              <Link to="/settings">
                <Settings />
                <span>Paramètres</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <NavUser />
      </SidebarFooter>
      <SidebarRail
        aria-label="Afficher ou masquer la barre latérale"
        title="Afficher ou masquer la barre latérale"
      />
    </Sidebar>
  );
}
