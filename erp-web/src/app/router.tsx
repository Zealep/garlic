import { createBrowserRouter } from "react-router";
import { CambiarClavePage } from "@/features/auth/CambiarClavePage";
import { LoginPage } from "@/features/auth/LoginPage";
import { AppShell } from "./AppShell";
import { NoEncontrado } from "./NoEncontrado";
import { RequiereSesion } from "./RequiereSesion";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <RequiereSesion permitirClaveTemporal />,
    children: [{ path: "/cambiar-clave", element: <CambiarClavePage /> }],
  },
  {
    element: <RequiereSesion />,
    children: [
      {
        element: <AppShell />,
        children: [
          // Cada módulo se carga al entrar (bundle inicial liviano para la tablet)
          {
            index: true,
            lazy: () => import("@/features/inicio/InicioPage").then((m) => ({ Component: m.InicioPage })),
          },
          {
            path: "lotes",
            lazy: () => import("@/features/lotes/LotesPage").then((m) => ({ Component: m.LotesPage })),
          },
          {
            path: "lotes/:id",
            lazy: () =>
              import("@/features/lotes/LoteDetallePage").then((m) => ({ Component: m.LoteDetallePage })),
          },
          { path: "*", element: <NoEncontrado /> },
        ],
      },
    ],
  },
]);
