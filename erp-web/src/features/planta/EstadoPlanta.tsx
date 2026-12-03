import { Badge } from "@/components/ui/badge"
import { ESTADOS_PLANTA, type EstadoPlanta as Estado } from "./consultas"


const VARIANTE = {
  POR_RECIBIR: "secondary",
  RECIBIDO_PARCIAL: "aviso",
  EN_CURADO: "outline",
  RECIBIDO: "exito",
} as const

/** Estado del lote de campo en planta (lo calcula el servidor). Siempre con texto, no solo color. */
export function EstadoPlanta({ estado }: { estado: Estado | undefined }) {
  if (!estado) return null
  return <Badge variant={VARIANTE[estado]}>{ESTADOS_PLANTA.find((e) => e.valor === estado)?.texto}</Badge>
}
