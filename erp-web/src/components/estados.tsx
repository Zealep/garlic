import { WarningCircleIcon } from "@phosphor-icons/react/dist/csr/WarningCircle"
import { mensajeDeError } from "@/api/errores"
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
      <Spinner etiqueta={texto} className="text-primary" />
      <span aria-hidden>{texto}</span>
    </div>
  )
}

export function Vacio({ texto }: { texto: string }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{texto}</p>
}

export function ErrorEstado({ error, reintentar }: { error: unknown; reintentar?: () => void }) {
  return (
    <Alert variant="destructive">
      <WarningCircleIcon weight="bold" aria-hidden />
      <AlertDescription>{mensajeDeError(error)}</AlertDescription>
      {reintentar ? (
        <AlertAction>
          <Button variant="outline" size="sm" onClick={reintentar}>
            Reintentar
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  )
}
