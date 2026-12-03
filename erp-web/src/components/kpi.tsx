import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Cifra destacada. Usar dentro de un `<dl>`. */
export function Kpi({
  etiqueta,
  valor,
  destacado,
}: {
  etiqueta: string
  valor: ReactNode
  destacado?: boolean
}) {
  return (
    <div className={cn("rounded-md border bg-card px-3 py-2", destacado && "border-primary/30 bg-accent")}>
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="font-heading text-base font-bold cifra">{valor}</dd>
    </div>
  )
}
