import type { Esquemas } from "@/api/tipos";

type EstadoPago = NonNullable<Esquemas["ResumenCompra"]["estadoPago"]>;

export const ESTADO_PAGO: Record<EstadoPago, { texto: string; tono: "neutro" | "ok" | "aviso" | "error" }> = {
  SIN_COMPRAS: { texto: "Sin compras", tono: "neutro" },
  POR_PAGAR: { texto: "Por pagar", tono: "aviso" },
  PARCIAL: { texto: "Pago parcial", tono: "aviso" },
  PAGADO: { texto: "Pagado", tono: "ok" },
  PAGADO_DE_MAS: { texto: "Pagado de más", tono: "error" },
};
