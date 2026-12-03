import { useId, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Contenedor de tabla accesible y adaptable (Modern Web Guidance "responsive-table"): región con nombre que se
 * puede desplazar con el teclado, caption y encabezado fijo; bajo 600 px las filas se apilan (ver `.tabla-region`
 * en index.css). Las celdas llevan `data-label` con el nombre de su columna; la primera columna es `<th scope="row">`.
 * Usar con TableHeader/TableBody/TableRow/TableHead/TableCell de shadcn.
 */
export function RegionTabla({
  titulo,
  tituloVisible = false,
  className,
  altoMaximo = "md:max-h-[70vh]",
  children,
}: {
  titulo: string
  tituloVisible?: boolean
  className?: string
  altoMaximo?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={id}
      className={cn("tabla-region", altoMaximo, className)}
    >
      <table className="w-full caption-top text-sm">
        <caption
          id={id}
          className={tituloVisible ? "px-4 pb-2 text-left font-heading text-base font-bold" : "sr-only"}
        >
          {titulo}
        </caption>
        {children}
      </table>
    </div>
  )
}
