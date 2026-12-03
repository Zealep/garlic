import { createBrowserRouter } from "react-router"
import { LoginPage } from "@/features/auth/LoginPage"
import {
  cargarCatalogosPlanta,
  cargarLotePlanta,
  cargarPlanta,
  cargarInicio,
  cargarLoteDetalle,
  cargarLotes,
  cargarPerfiles,
} from "./modulos"
import { NoEncontrado } from "./NoEncontrado"
import { RequiereSesion } from "./RequiereSesion"

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <RequiereSesion permitirClaveTemporal />,
    children: [
      {
        path: "/cambiar-clave",
        lazy: () =>
          import("@/features/auth/CambiarClavePage").then((m) => ({ Component: m.CambiarClavePage })),
      },
    ],
  },
  {
    element: <RequiereSesion />,
    children: [
      {
        // El layout (sidebar, sheet, tooltip de Radix) se baja después del login: la pantalla de entrada queda liviana
        lazy: () => import("./AppShell").then((m) => ({ Component: m.AppShell })),
        children: [
          // Cada módulo se carga al entrar (bundle inicial liviano para la tablet)
          { index: true, lazy: () => cargarInicio().then((m) => ({ Component: m.InicioPage })) },
          { path: "lotes", lazy: () => cargarLotes().then((m) => ({ Component: m.LotesPage })) },
          {
            path: "lotes/:id",
            lazy: () => cargarLoteDetalle().then((m) => ({ Component: m.LoteDetallePage })),
          },
          { path: "planta", lazy: () => cargarPlanta().then((m) => ({ Component: m.PlantaPage })) },
          {
            path: "planta/lotes/:id",
            lazy: () => cargarLotePlanta().then((m) => ({ Component: m.LotePlantaPage })),
          },
          {
            path: "catalogos-planta/:catalogo?",
            lazy: () => cargarCatalogosPlanta().then((m) => ({ Component: m.CatalogosPlantaPage })),
          },
          { path: "perfiles", lazy: () => cargarPerfiles().then((m) => ({ Component: m.PerfilesPage })) },
          { path: "*", element: <NoEncontrado /> },
        ],
      },
    ],
  },
])
