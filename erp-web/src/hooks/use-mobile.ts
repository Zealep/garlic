import { useSyncExternalStore } from "react"

// Guadalupe: bajo 1024 px el menú lateral pasa a cajón (tablet vertical y celular)
const MOBILE_BREAKPOINT = 1024
const CONSULTA = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

function suscribir(avisar: () => void) {
  const mql = window.matchMedia(CONSULTA)
  mql.addEventListener("change", avisar)
  return () => mql.removeEventListener("change", avisar)
}

/** Sin estado ni efecto: se lee de matchMedia y React se re-renderiza solo cuando cambia. */
export function useIsMobile() {
  return useSyncExternalStore(suscribir, () => window.matchMedia(CONSULTA).matches)
}
