import type { Esquemas } from "@/api/tipos"

type EstadoPago = NonNullable<Esquemas["ResumenCompra"]["estadoPago"]>
type Variante = "secondary" | "exito" | "aviso" | "destructive"

/** Estado de pago con texto (nunca solo color) y su variante de Badge. */
export const ESTADO_PAGO: Record<EstadoPago, { texto: string; variante: Variante }> = {
  SIN_COMPRAS: { texto: "Sin compras", variante: "secondary" },
  POR_PAGAR: { texto: "Por pagar", variante: "aviso" },
  PARCIAL: { texto: "Pago parcial", variante: "aviso" },
  PAGADO: { texto: "Pagado", variante: "exito" },
  PAGADO_DE_MAS: { texto: "Pagado de más", variante: "destructive" },
}
