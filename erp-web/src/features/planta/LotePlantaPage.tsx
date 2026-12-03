import { ArrowLeftIcon } from "@phosphor-icons/react/dist/csr/ArrowLeft"
import { CameraIcon } from "@phosphor-icons/react/dist/csr/Camera"
import { useState } from "react"
import { Link, useParams } from "react-router"
import type { CargaPlanta, RecepcionResponse } from "@/api/tipos"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { Kpi } from "@/components/kpi"
import { RegionTabla } from "@/components/tabla-datos"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PERMISO, usePermiso } from "@/features/auth/permisos"
import { fecha, fechaHora, kg, kgConSigno, porcentaje } from "@/lib/formato"
import { abrirFoto, useAnularRecepcion, useLotePlanta, useSubirFoto } from "./consultas"
import { EstadoPlanta } from "./EstadoPlanta"
import { FormularioRecepcion } from "./FormularioRecepcion"

const ENCABEZADO = "h-8 px-3 text-xs font-semibold text-muted-foreground"

/** Lote de campo en planta (E3): cargas y su recepción, curados y movimientos de MP. */
export function LotePlantaPage() {
  const { id = "" } = useParams()
  const consulta = useLotePlanta(id)
  const puedeRegistrar = usePermiso(PERMISO.plantaRecepcion)
  const [recibiendo, setRecibiendo] = useState<CargaPlanta | null>(null)

  if (consulta.isPending) return <Cargando />
  if (consulta.isError) return <ErrorEstado error={consulta.error} reintentar={() => void consulta.refetch()} />
  const { lote, cargas = [], sinCarga = [], curados = [], movimientos = [], toleranciaRecepcionPct } = consulta.data

  return (
    <div className="flex flex-col gap-4">
      <Link to="/planta" className="inline-flex items-center gap-1 self-start text-muted-foreground hover:underline">
        <ArrowLeftIcon aria-hidden /> Recepción en planta
      </Link>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-xl font-extrabold">{lote?.codigo}</h1>
        <EstadoPlanta estado={lote?.estado} />
        <p className="w-full text-muted-foreground">
          {lote?.agricultor} · {lote?.zona} · {lote?.variedad} · campaña {lote?.campania}
        </p>
      </header>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Kpi etiqueta="Cargas recibidas" valor={`${lote?.recibidas ?? 0} de ${lote?.cargas ?? 0}`} />
        <Kpi etiqueta="Kg brutos en campo" valor={kg(lote?.kgCampo)} />
        <Kpi etiqueta="Kg netos recibidos" valor={kg(lote?.kgNetoRecibido)} />
        <Kpi etiqueta="Stock de MP" valor={<span data-campo="stock">{kg(lote?.stockKg)}</span>} destacado />
      </dl>

      <Card className="py-0">
        <CardHeader className="pt-4">
          <CardTitle>
            <h2 className="font-heading text-base font-bold">Cargas</h2>
          </CardTitle>
          <p className="text-muted-foreground">
            Diferencia = bruto en planta − bruto en campo. Se resalta si pasa de ±{porcentaje(toleranciaRecepcionPct)}.
          </p>
        </CardHeader>
        <RegionTabla titulo="Cargas del lote y su recepción">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {["Carga", "Campo", "Planta", "Diferencia", "Recibida", ""].map((t, i) => (
                <TableHead key={i} scope="col" className={ENCABEZADO}>
                  {t || <span className="sr-only">Acciones</span>}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {cargas.map((c) => (
              <FilaCarga
                key={c.cargaId}
                carga={c}
                puedeRegistrar={puedeRegistrar}
                recibir={() => setRecibiendo(c)}
              />
            ))}
          </TableBody>
        </RegionTabla>
        {sinCarga.length > 0 ? (
          <CardContent className="py-3 text-muted-foreground">
            {sinCarga.length === 1 ? "Una recepción" : `${sinCarga.length} recepciones`} de cargas eliminadas después
            en la app de compras ({sinCarga.map((r) => kg(r.kgNeto)).join(", ")}). Revise con el comprador.
          </CardContent>
        ) : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="py-0">
          <CardHeader className="pt-4">
            <CardTitle>
              <h2 className="font-heading text-base font-bold">Curados</h2>
            </CardTitle>
          </CardHeader>
          {curados.length === 0 ? (
            <Vacio texto="Todavía no entra a curado." />
          ) : (
            <RegionTabla titulo="Curados del lote">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {["Inicio", "Entrada", "Salida", "Pérdida"].map((t) => (
                    <TableHead key={t} scope="col" className={ENCABEZADO}>
                      {t}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {curados.map((c) => (
                  <TableRow key={c.curadoId}>
                    <TableHead scope="row" className="h-auto px-3 py-1.5 font-normal">
                      {fecha(c.fechaInicio)}
                    </TableHead>
                    <TableCell data-label="Entrada" className="px-3 py-1.5 cifra">
                      {kg(c.kgEntrada)}
                    </TableCell>
                    <TableCell data-label="Salida" className="px-3 py-1.5 cifra">
                      {c.kgSalida == null ? <Badge variant="outline">En curado</Badge> : kg(c.kgSalida)}
                    </TableCell>
                    <TableCell data-label="Pérdida" className="px-3 py-1.5 cifra">
                      {kg(c.perdidaKg)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </RegionTabla>
          )}
        </Card>

        <Card className="py-0">
          <CardHeader className="pt-4">
            <CardTitle>
              <h2 className="font-heading text-base font-bold">Movimientos de materia prima</h2>
            </CardTitle>
          </CardHeader>
          {movimientos.length === 0 ? (
            <Vacio texto="Sin movimientos todavía." />
          ) : (
            <RegionTabla titulo="Kardex de materia prima del lote">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {["Fecha", "Movimiento", "Kg"].map((t) => (
                    <TableHead key={t} scope="col" className={ENCABEZADO}>
                      {t}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {movimientos.map((m) => (
                  <TableRow key={m.id}>
                    <TableHead scope="row" className="h-auto px-3 py-1.5 font-normal whitespace-nowrap">
                      {fechaHora(m.fecha)}
                    </TableHead>
                    <TableCell data-label="Movimiento" className="px-3 py-1.5">
                      {m.motivo}
                    </TableCell>
                    <TableCell data-label="Kg" className="px-3 py-1.5 text-right cifra">
                      {kgConSigno(m.kg)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </RegionTabla>
          )}
        </Card>
      </div>

      <Sheet open={recibiendo !== null} onOpenChange={(abierto) => (abierto ? null : setRecibiendo(null))}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-heading text-base font-bold">
              {recibiendo?.recepcion ? "Corregir recepción" : "Recibir carga"}
            </SheetTitle>
            <SheetDescription>{lote?.codigo} · {lote?.agricultor}</SheetDescription>
          </SheetHeader>
          {recibiendo ? (
            <FormularioRecepcion
              key={recibiendo.cargaId}
              carga={recibiendo}
              alTerminar={() => setRecibiendo(null)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </div>
  )
}

function FilaCarga({
  carga,
  puedeRegistrar,
  recibir,
}: {
  carga: CargaPlanta
  puedeRegistrar: boolean
  recibir: () => void
}) {
  const r = carga.recepcion
  return (
    <TableRow>
      <TableHead scope="row" className="h-auto px-3 py-1.5 font-normal">
        <span className="block font-medium">{fecha(carga.fecha)}</span>
        <span className="block text-xs text-muted-foreground">{carga.placa ?? "Sin placa"}</span>
      </TableHead>
      <TableCell data-label="Campo" className="px-3 py-1.5 cifra">
        {kg(carga.kg)}
      </TableCell>
      <TableCell data-label="Planta" className="px-3 py-1.5 cifra">
        {r ? (
          <>
            <span className="block">{kg(r.kgBruto)}</span>
            <span className="block text-xs text-muted-foreground">neto {kg(r.kgNeto)}</span>
          </>
        ) : (
          "—"
        )}
      </TableCell>
      <TableCell data-label="Diferencia" className="px-3 py-1.5 cifra">
        {r ? <Diferencia r={r} /> : "—"}
      </TableCell>
      <TableCell data-label="Recibida" className="px-3 py-1.5">
        {r ? fechaHora(r.fechaHora) : <Badge variant="secondary">Por recibir</Badge>}
      </TableCell>
      <TableCell data-label="Acciones" className="px-3 py-1.5">
        <div className="flex flex-wrap items-center justify-end gap-1">
          {r?.tieneFoto ? (
            <Button variant="ghost" size="sm" onClick={() => void abrirFoto(r.id ?? "")}>
              Ver ticket
            </Button>
          ) : null}
          {puedeRegistrar ? (
            r ? (
              <>
                <SubirFoto recepcionId={r.id ?? ""} reemplazar={r.tieneFoto === true} />
                <Button variant="ghost" size="sm" onClick={recibir}>
                  Corregir
                </Button>
                <AnularRecepcion recepcionId={r.id ?? ""} />
              </>
            ) : (
              <Button size="sm" onClick={recibir}>
                Recibir
              </Button>
            )
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  )
}

function Diferencia({ r }: { r: RecepcionResponse }) {
  if (r.kgCampo == null) return <span className="text-muted-foreground">Carga eliminada en campo</span>
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <span>{kgConSigno(r.diferenciaKg)}</span>
      {r.fueraDeTolerancia ? (
        <Badge variant="aviso">{porcentaje(r.diferenciaPct, true)} fuera de tolerancia</Badge>
      ) : (
        <span className="text-xs text-muted-foreground">{porcentaje(r.diferenciaPct, true)}</span>
      )}
    </span>
  )
}

/** Foto del ticket de balanza: en la tablet abre la cámara trasera. */
function SubirFoto({ recepcionId, reemplazar }: { recepcionId: string; reemplazar: boolean }) {
  const subir = useSubirFoto()
  const id = `foto-${recepcionId}`
  return (
    <>
      <input
        id={id}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          if (archivo) subir.mutate({ id: recepcionId, archivo })
          e.target.value = ""
        }}
      />
      <Button variant="ghost" size="sm" asChild disabled={subir.isPending}>
        <label htmlFor={id} className="cursor-pointer">
          <CameraIcon aria-hidden />
          {subir.isPending ? "Subiendo…" : reemplazar ? "Cambiar ticket" : "Foto del ticket"}
        </label>
      </Button>
      {subir.isError ? <ErrorEstado error={subir.error} /> : null}
    </>
  )
}

function AnularRecepcion({ recepcionId }: { recepcionId: string }) {
  const anular = useAnularRecepcion()
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Anular
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Anular esta recepción?</AlertDialogTitle>
          <AlertDialogDescription>
            La carga vuelve a quedar por recibir y sus kg salen del stock (queda registrado en los movimientos).
          </AlertDialogDescription>
        </AlertDialogHeader>
        {anular.isError ? <ErrorEstado error={anular.error} /> : null}
        <AlertDialogFooter>
          <AlertDialogCancel autoFocus>Volver</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => anular.mutate(recepcionId)}>
            Anular recepción
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
