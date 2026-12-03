import { KeyIcon } from "@phosphor-icons/react/dist/csr/Key"
import { SignOutIcon } from "@phosphor-icons/react/dist/csr/SignOut"
import { useQueryClient } from "@tanstack/react-query"
import { Link, NavLink, Outlet, matchPath, useLocation } from "react-router"
import { Button } from "@/components/ui/button"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { salir, useRefrescoDeSesion, useSesion } from "@/features/auth/acceso"
import { useEsAdmin } from "@/features/auth/permisos"
import { MODULOS } from "./modulos"

function MenuModulos() {
  const { pathname } = useLocation()
  const { isMobile, setOpenMobile } = useSidebar()
  const admin = useEsAdmin()
  return (
    <SidebarMenu>
      {MODULOS.filter((m) => admin || !m.soloAdmin).map(({ ruta, texto, icono: Icono, cargar }) => {
        const activo = matchPath({ path: ruta, end: ruta === "/" }, pathname) !== null
        return (
          <SidebarMenuItem key={ruta}>
            <SidebarMenuButton
              asChild
              isActive={activo}
              className="data-active:bg-sidebar-primary data-active:text-sidebar-primary-foreground"
            >
              <NavLink
                to={ruta}
                end={ruta === "/"}
                onMouseEnter={() => void cargar()}
                onFocus={() => void cargar()}
                onClick={() => isMobile && setOpenMobile(false)}
              >
                <Icono weight="bold" aria-hidden />
                <span>{texto}</span>
              </NavLink>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )
      })}
    </SidebarMenu>
  )
}

function Cabecera() {
  const s = useSesion()
  const queryClient = useQueryClient()
  const { isMobile, openMobile, open } = useSidebar()
  if (s.estado !== "activa") return null

  const cerrarSesion = async () => {
    await salir()
    queryClient.clear()
  }

  return (
    <header className="sticky top-0 z-10 flex h-12 items-center gap-1.5 border-b bg-background/95 px-2 backdrop-blur lg:px-4">
      <SidebarTrigger size="icon" aria-expanded={isMobile ? openMobile : open} />
      <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
        <span className="font-semibold text-foreground">{s.empresa.razonSocial}</span>
        <span className="hidden sm:inline"> · RUC {s.empresa.ruc}</span>
      </p>
      <span className="hidden text-xs font-medium md:inline">{s.usuario.nombres}</span>
      <Button asChild variant="ghost" size="icon" title="Cambiar contraseña">
        <Link to="/cambiar-clave" aria-label="Cambiar contraseña">
          <KeyIcon aria-hidden />
        </Link>
      </Button>
      <Button variant="ghost" onClick={() => void cerrarSesion()} aria-label="Salir">
        <SignOutIcon aria-hidden />
        <span className="hidden sm:inline">Salir</span>
      </Button>
    </header>
  )
}

export function AppShell() {
  useRefrescoDeSesion()
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-3 py-3">
          <Link to="/" className="rounded-lg px-2 py-1">
            <img
              src="/marca/logo-blanco.png"
              alt="Agroexportadora Guadalupe — Inicio"
              className="h-8 w-auto"
            />
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <nav aria-label="Módulos">
                <MenuModulos />
              </nav>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <Cabecera />
        <div className="mx-auto w-full max-w-[96rem] flex-1 p-3 lg:p-5">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
