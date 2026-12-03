/**
 * Formato de cifras para mostrar. Los valores ya vienen calculados y redondeados por el servidor
 * (funcional §8 regla 12): aquí solo se fija cuántos decimales se muestran, nunca se recalcula.
 */
const VACIO = "—"

function numero(valor: number | null | undefined, decimales: number) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return VACIO
  return new Intl.NumberFormat("es-PE", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor)
}

export const kg = (v: number | null | undefined) => (v == null ? VACIO : `${numero(v, 2)} kg`)
export const soles = (v: number | null | undefined) => (v == null ? VACIO : `S/ ${numero(v, 2)}`)
/** Precio o costo por kg con los decimales del servidor (C.U. MP y precios: 4; C.U. packing: 2). */
export const solesPorKg = (v: number | null | undefined, decimales = 4) =>
  v == null ? VACIO : `S/ ${numero(v, decimales)}/kg`
export const entero = (v: number | null | undefined) => numero(v, 0)
/** Porcentaje con signo cuando es una diferencia (ej. "−2,00 %"). */
export const porcentaje = (v: number | null | undefined, conSigno = false) =>
  v == null ? VACIO : `${conSigno && v > 0 ? "+" : ""}${numero(v, 2)} %`
/** Diferencia de kg con signo ("+50,00 kg", "−300,00 kg"). */
export const kgConSigno = (v: number | null | undefined) =>
  v == null ? VACIO : `${v > 0 ? "+" : ""}${numero(v, 2)} kg`

/** Fecha y hora de un instante, en la hora de Perú. */
export function fechaHora(iso: string | null | undefined) {
  if (!iso) return VACIO
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? VACIO
    : new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Lima",
      }).format(d)
}

/** Fecha ISO `yyyy-mm-dd` sin pasar por zona horaria (evita que el día cambie). */
export function fecha(iso: string | null | undefined) {
  if (!iso) return VACIO
  const [a, m, d] = iso.slice(0, 10).split("-")
  return a && m && d ? `${d}/${m}/${a}` : VACIO
}
