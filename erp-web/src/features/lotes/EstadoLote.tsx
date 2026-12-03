import type { LoteResponse } from "@/api/tipos"
import { Badge } from "@/components/ui/badge"

export function EstadoLote({ estado }: { estado: LoteResponse["estado"] }) {
  return estado === "ANULADO" ? (
    <Badge variant="destructive">Anulado</Badge>
  ) : (
    <Badge variant="exito">Activo</Badge>
  )
}
