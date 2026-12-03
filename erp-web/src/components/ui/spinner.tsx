import { cn } from "@/lib/utils"

/** Indicador de carga indeterminado (`<progress>` sin value): lo anuncian los lectores de pantalla. */
function Spinner({
  className,
  etiqueta = "Cargando",
  ...props
}: React.ComponentProps<"progress"> & { etiqueta?: string }) {
  return (
    <progress data-slot="spinner" aria-label={etiqueta} className={cn("spinner", className)} {...props} />
  )
}

export { Spinner }
