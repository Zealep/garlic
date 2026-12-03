/**
 * Formato de cifras para mostrar. Los valores ya vienen calculados y redondeados por el servidor
 * (funcional §8 regla 12): aquí solo se fija cuántos decimales se muestran, nunca se recalcula.
 */
const VACIO = "—";

function numero(valor: number | null | undefined, decimales: number) {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return VACIO;
  return new Intl.NumberFormat("es-PE", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor);
}

export const kg = (v: number | null | undefined) => (v == null ? VACIO : `${numero(v, 2)} kg`);
export const soles = (v: number | null | undefined) => (v == null ? VACIO : `S/ ${numero(v, 2)}`);
/** Precio o costo por kg con los decimales del servidor (C.U. MP y precios: 4; C.U. packing: 2). */
export const solesPorKg = (v: number | null | undefined, decimales = 4) =>
  v == null ? VACIO : `S/ ${numero(v, decimales)}/kg`;
export const entero = (v: number | null | undefined) => numero(v, 0);

/** Fecha ISO `yyyy-mm-dd` sin pasar por zona horaria (evita que el día cambie). */
export function fecha(iso: string | null | undefined) {
  if (!iso) return VACIO;
  const [a, m, d] = iso.slice(0, 10).split("-");
  return a && m && d ? `${d}/${m}/${a}` : VACIO;
}
