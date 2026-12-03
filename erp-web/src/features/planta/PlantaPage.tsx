import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass"
import { useDeferredValue, useState } from "react"
import { Link } from "react-router"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { RegionTabla } from "@/components/tabla-datos"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PERMISO, usePermiso } from "@/features/auth/permisos"
import { kg } from "@/lib/formato"
import { ESTADOS_PLANTA, type EstadoPlanta as Estado, useLotesPlanta } from "./consultas"
import { SeccionCurados } from "./Curados"
import { EstadoPlanta } from "./EstadoPlanta"
import { ParametrosPlanta } from "./ParametrosPlanta"

const ENCABEZADO = "h-8 px-3 text-xs font-semibold text-muted-foreground"

/** Recepción en planta y curado (E3). */
export function PlantaPage() {
  const editaParametros = usePermiso(PERMISO.plantaParametro)
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-extrabold">Recepción en planta</h1>
        <p className="text-muted-foreground">
          Lotes de campo con cargas: se reciben por carga y luego pasan a curado. El stock es de materia prima en kg.
        </p>
      </header>
      <ListaLotes />
      <SeccionCurados />
      {editaParametros ? <ParametrosPlanta /> : null}
    </div>
  )
}

function ListaLotes() {
  const [estado, setEstado] = useState<Estado | "">("POR_RECIBIR")
  const [texto, setTexto] = useState("")
  const q = useDeferredValue(texto.trim())
  const lotes = useLotesPlanta(estado || undefined, q)

  return (
    <Card className="gap-0 py-0">
      <div className="flex flex-wrap items-end gap-3 p-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="planta-estado">Estado</Label>
          <NativeSelect
            id="planta-estado"
            value={estado}
            onChange={(e) => setEstado(e.target.value as Estado | "")}
          >
            <NativeSelectOption value="">Todos</NativeSelectOption>
            {ESTADOS_PLANTA.map((e) => (
              <NativeSelectOption key={e.valor} value={e.valor}>
                {e.texto}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="flex min-w-56 flex-1 flex-col gap-1">
          <Label htmlFor="planta-buscar">Buscar</Label>
          <div className="relative">
            <MagnifyingGlassIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="planta-buscar"
              type="search"
              className="pl-8"
              placeholder="Código, agricultor o zona"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </div>
        </div>
      </div>
      {lotes.isPending ? (
        <div className="px-4 pb-4">
          <Cargando />
        </div>
      ) : lotes.isError ? (
        <div className="px-4 pb-4">
          <ErrorEstado error={lotes.error} reintentar={() => void lotes.refetch()} />
        </div>
      ) : lotes.data.length === 0 ? (
        <Vacio texto="No hay lotes en este estado." />
      ) : (
        <RegionTabla titulo="Lotes de campo en planta">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {["Lote", "Agricultor", "Estado", "Cargas", "Kg campo", "Stock MP"].map((t) => (
                <TableHead key={t} scope="col" className={ENCABEZADO}>
                  {t}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {lotes.data.map((l) => (
              <TableRow key={l.loteId}>
                <TableHead scope="row" className="h-auto px-3 py-1.5 font-normal">
                  <Link to={`/planta/lotes/${l.loteId}`} className="font-medium text-primary hover:underline">
                    {l.codigo}
                  </Link>
                  <span className="block text-xs text-muted-foreground">{l.zona}</span>
                </TableHead>
                <TableCell data-label="Agricultor" className="px-3 py-1.5">
                  {l.agricultor}
                </TableCell>
                <TableCell data-label="Estado" className="px-3 py-1.5">
                  <EstadoPlanta estado={l.estado} />
                </TableCell>
                <TableCell data-label="Cargas" className="px-3 py-1.5 cifra">
                  {l.recibidas} de {l.cargas}
                </TableCell>
                <TableCell data-label="Kg campo" className="px-3 py-1.5 cifra">
                  {kg(l.kgCampo)}
                </TableCell>
                <TableCell data-label="Stock MP" className="px-3 py-1.5 cifra">
                  {kg(l.stockKg)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </RegionTabla>
      )}
    </Card>
  )
}
