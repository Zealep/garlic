import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft"
import type { ReactNode } from "react"
import { Link, useParams } from "react-router"
import type { CompraLoteResponse, LoteResponse } from "@/api/tipos"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { Kpi } from "@/components/kpi"
import { RegionTabla } from "@/components/tabla-datos"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PERMISO, usePermiso } from "@/features/auth/permisos"
import { cn } from "@/lib/utils"
import { entero, fecha, kg, soles, solesPorKg } from "@/lib/formato"
import { useCompraLote, useLote } from "./consultas"
import { EstadoLote } from "./EstadoLote"
import { ESTADO_PAGO } from "./estadoPago"

export function LoteDetallePage() {
  const { id = "" } = useParams()
  // Lote y compra se piden en paralelo (sin cascada)
  const lote = useLote(id)
  const compra = useCompraLote(id)

  return (
    <div className="flex flex-col gap-4">
      <Button asChild variant="link" className="self-start px-0">
        <Link to="/lotes">
          <ArrowLeftIcon weight="bold" aria-hidden />
          Lotes de campo
        </Link>
      </Button>
      {lote.isPending ? (
        <Cargando />
      ) : lote.isError ? (
        <ErrorEstado error={lote.error} reintentar={() => void lote.refetch()} />
      ) : (
        <>
          <DatosLote lote={lote.data} />
          {compra.isPending ? (
            <Cargando texto="Cargando la compra…" />
          ) : compra.isError ? (
            <ErrorEstado error={compra.error} reintentar={() => void compra.refetch()} />
          ) : (
            <Compra compra={compra.data} />
          )}
        </>
      )}
    </div>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{etiqueta}</dt>
      <dd className="text-sm font-medium">{children || "—"}</dd>
    </div>
  )
}

function Titulo({ children }: { children: ReactNode }) {
  return (
    <CardTitle>
      <h2 className="font-heading text-base font-bold">{children}</h2>
    </CardTitle>
  )
}

function DatosLote({ lote }: { lote: LoteResponse }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-extrabold">{lote.codigo}</h1>
          <EstadoLote estado={lote.estado} />
        </div>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-6">
          <Dato etiqueta="Agricultor">{lote.agricultor?.nombres}</Dato>
          <Dato etiqueta="Proveedor">{lote.proveedor?.nombres}</Dato>
          <Dato etiqueta="Zona">{lote.zona}</Dato>
          <Dato etiqueta="Ciudad / CCPP">{lote.localidad?.nombre}</Dato>
          <Dato etiqueta="Campaña">{lote.campania?.nombre ?? lote.campania?.codigo}</Dato>
          <Dato etiqueta="Variedad">{lote.variedad?.nombre}</Dato>
          <Dato etiqueta="Tipo de compra">{lote.tipoCompra?.nombre}</Dato>
          <Dato etiqueta="Titular de la liquidación">{lote.titularLiquidacion?.nombres}</Dato>
          <Dato etiqueta="Arrancado">{fecha(lote.fechaArrancado)}</Dato>
          <Dato etiqueta="Corte">{fecha(lote.fechaCorte)}</Dato>
          <Dato etiqueta="Carga">{fecha(lote.fechaCarga)}</Dato>
          {lote.mapsUrl ? (
            <Dato etiqueta="Ubicación">
              <a href={lote.mapsUrl} target="_blank" rel="noreferrer" className="text-primary underline">
                Ver en el mapa
              </a>
            </Dato>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  )
}

/** Todo viene calculado por el servidor (CalculoCompra): aquí no se recalcula nada. */
function Compra({ compra }: { compra: CompraLoteResponse }) {
  // El servidor ya omite lo que el perfil no puede ver (E1); aquí se ocultan las tarjetas y columnas vacías
  const verPrecio = usePermiso(PERMISO.precioVer)
  const verPago = usePermiso(PERMISO.pagoVer)
  const verCosto = usePermiso(PERMISO.costoVer)
  const r = compra.resumen
  const estado = verPago && r?.estadoPago ? ESTADO_PAGO[r.estadoPago] : null
  const cargas = compra.cargas ?? []
  const gastos = compra.gastos ?? []
  const pagos = compra.pagos ?? []
  const f = compra.fijacion

  return (
    <>
      <Card>
        <CardHeader>
          <Titulo>Balance de la compra</Titulo>
          {estado ? (
            <CardAction>
              <Badge variant={estado.variante}>{estado.texto}</Badge>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-2 md:grid-cols-4" data-testid="resumen-compra">
            <Kpi etiqueta="Kg netos" valor={<span data-campo="kgNetos">{kg(r?.kgNetos)}</span>} />
            {verPrecio ? (
              <Kpi
                etiqueta="Total materia prima"
                valor={<span data-campo="totalMp">{soles(r?.totalMp)}</span>}
              />
            ) : null}
            {verPago ? (
              <>
                <Kpi
                  etiqueta="Pagado"
                  valor={<span data-campo="totalPagado">{soles(r?.totalPagado)}</span>}
                />
                <Kpi etiqueta="Saldo" destacado valor={<span data-campo="saldo">{soles(r?.saldo)}</span>} />
              </>
            ) : null}
            {verCosto ? (
              <>
                <Kpi
                  etiqueta="Gastos vinculados"
                  valor={<span data-campo="gastosVinculados">{soles(r?.gastosVinculados)}</span>}
                />
                <Kpi
                  etiqueta="Costo puesto en packing"
                  valor={<span data-campo="costoPacking">{soles(r?.costoPacking)}</span>}
                />
              </>
            ) : null}
            {verPrecio ? (
              <Kpi
                etiqueta="C.U. materia prima"
                valor={<span data-campo="cuMp">{solesPorKg(r?.cuMp)}</span>}
              />
            ) : null}
            {verCosto ? (
              <Kpi
                etiqueta="C.U. puesto en packing"
                destacado
                valor={<span data-campo="cuPacking">{solesPorKg(r?.cuPacking, 2)}</span>}
              />
            ) : null}
          </dl>
        </CardContent>
      </Card>

      {verPrecio ? (
        <Card>
          <CardHeader>
            <Titulo>Fijación de precio</Titulo>
          </CardHeader>
          <CardContent>
            {!f ? (
              <p className="text-muted-foreground">Sin precio fijado.</p>
            ) : (
              <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
                <Kpi etiqueta="Precio técnico" valor={solesPorKg(f.precioTecnico)} />
                <Kpi etiqueta="Gasto de llenado" valor={solesPorKg(f.gastoLlenado)} />
                <Kpi etiqueta="Precio pactado" destacado valor={solesPorKg(f.precioPactado)} />
                <Kpi etiqueta="Fecha del pacto" valor={fecha(f.fechaPacto)} />
              </dl>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Tabla
        titulo={`Cargas (${cargas.length})`}
        vacio="Sin cargas registradas."
        columnas={
          verPrecio
            ? ["Fecha", "Placa", "Empaques", "Kg", "Destare", "Kg netos", "Precio", "Total"]
            : ["Fecha", "Placa", "Empaques", "Kg", "Destare", "Kg netos"]
        }
        numericas={[2, 3, 4, 5, 6, 7]}
        filas={cargas.map((c) => [
          fecha(c.fecha),
          c.placa,
          `${entero(c.cantidadEmpaques)} ${c.tipoEmpaque ?? ""}`,
          kg(c.kg),
          kg(c.destareKg),
          kg(c.kgNeto),
          ...(verPrecio ? [solesPorKg(c.precioKg), soles(c.total)] : []),
        ])}
        claves={cargas.map((c) => c.id ?? "")}
      />
      {verCosto ? (
        <Tabla
          titulo={`Gastos vinculados (${gastos.length})`}
          vacio="Sin gastos vinculados."
          columnas={["Fecha", "Tipo", "Descripción", "Monto"]}
          numericas={[3]}
          filas={gastos.map((g) => [fecha(g.fecha), g.tipoGasto, g.descripcion, soles(g.monto)])}
          claves={gastos.map((g) => g.id ?? "")}
        />
      ) : null}
      {verPago ? (
        <Tabla
          titulo={`Pagos (${pagos.length})`}
          vacio="Sin pagos registrados."
          columnas={["Fecha", "Condición", "Beneficiario", "Referencia", "Monto"]}
          numericas={[4]}
          filas={pagos.map((p) => [
            fecha(p.fecha),
            p.condicionPago,
            p.beneficiario,
            p.referencia,
            soles(p.monto),
          ])}
          claves={pagos.map((p) => p.id ?? "")}
        />
      ) : null}
    </>
  )
}

/** Tabla de solo lectura: la primera columna es el encabezado de fila. */
function Tabla({
  titulo,
  vacio,
  columnas,
  numericas,
  filas,
  claves,
}: {
  titulo: string
  vacio: string
  columnas: string[]
  numericas: number[]
  filas: ReactNode[][]
  claves: string[]
}) {
  const alinear = (i: number) => (numericas.includes(i) ? "cifra text-right" : "")
  return (
    <Card className="pb-0">
      <CardHeader>
        <Titulo>{titulo}</Titulo>
      </CardHeader>
      {filas.length === 0 ? (
        <CardContent className="pb-(--card-spacing)">
          <Vacio texto={vacio} />
        </CardContent>
      ) : (
        <RegionTabla titulo={titulo} altoMaximo="md:max-h-[60vh]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columnas.map((c, i) => (
                <TableHead
                  key={c}
                  scope="col"
                  className={cn(
                    "h-8 px-3 text-xs font-semibold text-muted-foreground first:pl-4 last:pr-4",
                    alinear(i),
                  )}
                >
                  {c}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila, f) => (
              <TableRow key={claves[f] || f}>
                {fila.map((celda, i) =>
                  i === 0 ? (
                    <TableHead
                      key={i}
                      scope="row"
                      className="h-auto py-1.5 pr-3 pl-4 font-medium whitespace-nowrap"
                    >
                      {celda || "—"}
                    </TableHead>
                  ) : (
                    <TableCell
                      key={i}
                      data-label={columnas[i]}
                      className={cn("px-3 py-1.5 whitespace-nowrap last:pr-4", alinear(i))}
                    >
                      {celda || "—"}
                    </TableCell>
                  ),
                )}
              </TableRow>
            ))}
          </TableBody>
        </RegionTabla>
      )}
    </Card>
  )
}
