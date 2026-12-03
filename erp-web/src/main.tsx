import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { RouterProvider } from "react-router/dom"
import { ErrorApi } from "@/api/errores"
import { sesion } from "@/api/sesion"
import { router } from "@/app/router"
import { TooltipProvider } from "@/components/ui/tooltip"
import { restaurarSesion } from "@/features/auth/acceso"
import "./index.css"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // 4xx no se reintenta (404, 422…): no va a cambiar
      retry: (fallos, error) => !(error instanceof ErrorApi && error.status < 500) && fallos < 2,
    },
  },
})

if (sesion.obtener().estado === "restaurando") void restaurarSesion()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RouterProvider router={router} />
      </TooltipProvider>
    </QueryClientProvider>
  </StrictMode>,
)
