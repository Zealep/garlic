import { House, List, Plant, SignOut, X, Key } from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router";
import { salir, useSesion } from "@/features/auth/acceso";
import { cn } from "@/lib/cn";

interface Destino {
  a: string;
  texto: string;
  icono: Icon;
}

/** Un destino por módulo; los de planta se agregan en sus entregas (E2 en adelante). */
const MENU: Destino[] = [
  { a: "/", texto: "Inicio", icono: House },
  { a: "/lotes", texto: "Lotes de campo", icono: Plant },
];

function Menu({ alElegir }: { alElegir?: () => void }) {
  return (
    <nav aria-label="Módulos" className="flex flex-col gap-1">
      {MENU.map(({ a, texto, icono: Icono }) => (
        <NavLink
          key={a}
          to={a}
          end={a === "/"}
          onClick={alElegir}
          className={({ isActive }) =>
            cn(
              "rounded-control flex min-h-12 items-center gap-3 px-4 font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white",
              isActive && "text-primario-oscuro hover:text-primario-oscuro bg-white hover:bg-white",
            )
          }
        >
          <Icono size={22} weight="bold" aria-hidden />
          {texto}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const s = useSesion();
  const queryClient = useQueryClient();
  const [abierto, setAbierto] = useState(false);
  if (s.estado !== "activa") return null;

  const cerrarSesion = async () => {
    await salir();
    queryClient.clear();
  };

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      {/* Menú lateral: fijo desde 1024 px; cajón en pantallas menores */}
      <aside
        className={cn(
          "bg-primario-oscuro fixed inset-y-0 left-0 z-30 flex w-[260px] flex-col p-4 transition-transform duration-200 lg:static lg:translate-x-0",
          abierto ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-6 flex items-center justify-between">
          <Link to="/" className="rounded-control px-2 py-1">
            <img
              src="/marca/logo-blanco.png"
              alt="Agroexportadora Guadalupe — Inicio"
              className="h-10 w-auto"
            />
          </Link>
          <button
            className="rounded-control grid size-12 place-items-center text-white lg:hidden"
            onClick={() => setAbierto(false)}
            aria-label="Cerrar menú"
          >
            <X size={22} weight="bold" />
          </button>
        </div>
        <Menu alElegir={() => setAbierto(false)} />
      </aside>
      {abierto && (
        <div
          className="bg-tinta/40 fixed inset-0 z-20 lg:hidden"
          onClick={() => setAbierto(false)}
          aria-hidden
        />
      )}

      <div className="flex min-w-0 flex-col">
        <header className="border-borde bg-fondo/95 sticky top-0 z-10 flex min-h-16 items-center gap-3 border-b px-4 backdrop-blur lg:px-8">
          <button
            className="rounded-control hover:bg-superficie-alt grid size-12 place-items-center lg:hidden"
            onClick={() => setAbierto(true)}
            aria-label="Abrir menú"
          >
            <List size={24} weight="bold" />
          </button>
          <p className="text-tinta-suave min-w-0 flex-1 truncate text-sm">
            <span className="text-tinta font-semibold">{s.empresa.razonSocial}</span>
            <span className="hidden sm:inline"> · RUC {s.empresa.ruc}</span>
          </p>
          <span className="hidden text-sm font-medium md:inline" data-testid="usuario-actual">
            {s.usuario.nombres}
          </span>
          <Link
            to="/cambiar-clave"
            className="rounded-control text-tinta-suave hover:bg-superficie-alt grid size-12 place-items-center"
            aria-label="Cambiar contraseña"
            title="Cambiar contraseña"
          >
            <Key size={22} />
          </Link>
          <button
            onClick={() => void cerrarSesion()}
            aria-label="Salir"
            className="rounded-control text-tinta-suave hover:bg-superficie-alt hover:text-tinta inline-flex min-h-12 items-center gap-2 px-3"
          >
            <SignOut size={22} aria-hidden />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
