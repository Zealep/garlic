import { useSesion } from "./acceso"

/** Códigos de permiso del backend (permiso.Permiso). El servidor ya omite lo que no corresponde; aquí solo se oculta. */
export const PERMISO = {
  precioVer: "compra.precio.ver",
  pagoVer: "compra.pago.ver",
  costoVer: "compra.costo.ver",
  compraRegistrar: "compra.registrar",
  plantaCatalogo: "planta.catalogo.editar",
  plantaRecepcion: "planta.recepcion.registrar",
  plantaParametro: "planta.parametro.editar",
} as const
export type CodigoPermiso = (typeof PERMISO)[keyof typeof PERMISO]

export function usePermiso(codigo: CodigoPermiso): boolean {
  const s = useSesion()
  return s.estado === "activa" && (s.usuario.permisos ?? []).includes(codigo)
}

export function useEsAdmin(): boolean {
  const s = useSesion()
  return s.estado === "activa" && s.usuario.admin === true
}
