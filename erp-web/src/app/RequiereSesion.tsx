import { Navigate, Outlet, useLocation } from "react-router";
import { Cargando } from "@/components/ui/Estados";
import { useSesion } from "@/features/auth/acceso";

/** Rutas privadas: sin sesión → login; con clave temporal → cambio obligatorio antes de ver el menú. */
export function RequiereSesion({ permitirClaveTemporal = false }: { permitirClaveTemporal?: boolean }) {
  const s = useSesion();
  const ubicacion = useLocation();

  if (s.estado === "restaurando") {
    return (
      <main className="grid min-h-dvh place-items-center">
        <Cargando texto="Recuperando su sesión…" />
      </main>
    );
  }
  if (s.estado === "anonimo") {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname + ubicacion.search }} />;
  }
  if (s.usuario.debeCambiarClave && !permitirClaveTemporal) {
    return <Navigate to="/cambiar-clave" replace />;
  }
  return <Outlet />;
}
