import { Link } from "react-router"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useSesion } from "@/features/auth/acceso"
import { PERMISO, usePermiso } from "@/features/auth/permisos"
import { usePendientesPago } from "@/features/lotes/consultas"
import { ESTADO_PAGO } from "@/features/lotes/estadoPago"
import { soles } from "@/lib/formato"

export function InicioPage() {
  const s = useSesion()
  const verPagos = usePermiso(PERMISO.pagoVer)
  const nombre = s.estado === "activa" ? s.usuario.nombres : ""

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-extrabold">Hola, {nombre}</h1>
        <p className="text-sm text-muted-foreground">
          Resumen de la compra en campo. Los módulos de planta llegan en las próximas entregas.
        </p>
      </header>

      {verPagos ? <PendientesDePago /> : null}
    </div>
  )
}

/** Solo con permiso de ver pagos: sin él ni se pide (el servidor respondería 403). */
function PendientesDePago() {
  const pendientes = usePendientesPago()
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-base font-bold">
          <h2>Pendientes de pago</h2>
        </CardTitle>
        <CardAction>
          <Button asChild variant="link">
            <Link to="/lotes">Ver lotes</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {pendientes.isPending ? (
          <Cargando />
        ) : pendientes.isError ? (
          <ErrorEstado error={pendientes.error} reintentar={() => void pendientes.refetch()} />
        ) : pendientes.data.length === 0 ? (
          <Vacio texto="No hay lotes con saldo pendiente." />
        ) : (
          <ul className="divide-y">
            {pendientes.data.map((p) => {
              const estado = p.estadoPago ? ESTADO_PAGO[p.estadoPago] : null
              return (
                <li key={p.loteId}>
                  <Link
                    to={`/lotes/${p.loteId}`}
                    className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-0.5 rounded-md px-2 py-1 text-sm hover:bg-accent"
                  >
                    <span className="font-heading font-bold">{p.loteCodigo}</span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {p.agricultor} · {p.zona}
                    </span>
                    {estado ? <Badge variant={estado.variante}>{estado.texto}</Badge> : null}
                    <span className="font-semibold cifra">Saldo {soles(p.saldo)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
