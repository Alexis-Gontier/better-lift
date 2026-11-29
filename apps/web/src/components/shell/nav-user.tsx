import { Link } from "@tanstack/react-router";
import { ChevronsUpDown, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useDeconnexion } from "@/components/use-deconnexion";
import { auth } from "@/lib/auth";
import { initials } from "@/lib/format";

/**
 * Le compte, en pied de barre : initiale, nom, e-mail ; un clic ouvre son menu. Barre repliée,
 * il ne reste que l'initiale. Le menu s'ouvre à droite de la barre, ou au-dessus en tiroir.
 */
export function NavUser() {
  const deconnecter = useDeconnexion();
  const { isMobile } = useSidebar();
  // La garde de `_app` assure qu'une session est là.
  const user = auth.session?.user;
  const nom = user?.name ?? "";
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              aria-label="Mon compte"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="size-8 rounded-lg">
                <AvatarFallback className="rounded-lg text-xs">{initials(nom)}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate font-medium">{nom}</span>
                <span className="truncate text-muted-foreground text-xs">{user?.email}</span>
              </div>
              <ChevronsUpDown className="ml-auto text-muted-foreground" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side={isMobile ? "top" : "right"}
            align="end"
            sideOffset={8}
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
          >
            <DropdownMenuLabel className="flex flex-col">
              <span className="font-medium text-foreground">{nom}</span>
              <span className="font-normal text-muted-foreground text-xs">{user?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link to="/settings">
                  <Settings /> Paramètres
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void deconnecter()}>
                <LogOut /> Se déconnecter
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
