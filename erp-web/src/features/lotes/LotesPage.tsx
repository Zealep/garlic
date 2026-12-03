import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass"
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table"
import { useEffect, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"
import type { LoteResponse } from "@/api/tipos"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { RegionTabla } from "@/components/tabla-datos"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fecha } from "@/lib/formato"
import { useLotes } from "./consultas"
import { EstadoLote } from "./EstadoLote"

// Estables a nivel de módulo (TanStack Table v9: features, columnas y datos vacíos no deben recrearse)
const features = tableFeatures({})
const columna = createColumnHelper<typeof features, LoteResponse>()
const columnas = columna.columns([
  columna.accessor("codigo", {
    header: "Lote",
    cell: (c) => (
      <Link
        to={`/lotes/${c.row.original.id}`}
        className="font-heading font-bold whitespace-nowrap hover:underline"
      >
        {c.getValue()}
      </Link>
    ),
  }),
  columna.accessor((l) => l.agricultor?.nombres, { id: "agricultor", header: "Agricultor" }),
  columna.accessor("zona", { header: "Zona" }),
  columna.accessor((l) => l.variedad?.nombre, { id: "variedad", header: "Variedad" }),
  columna.accessor((l) => l.campania?.nombre ?? l.campania?.codigo, { id: "campania", header: "Campaña" }),
  columna.accessor("fechaCorte", { header: "Corte", cell: (c) => fecha(c.getValue()) }),
  columna.accessor("estado", { header: "Estado", cell: (c) => <EstadoLote estado={c.getValue()} /> }),
])
const SIN_FILAS: LoteResponse[] = []

export function LotesPage() {
  const navegar = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get("q") ?? ""
  const pagina = Number(params.get("pagina") ?? "0") || 0
  const [texto, setTexto] = useState(q)

  // Busca 300 ms después de dejar de escribir (q en la URL: se puede compartir y volver atrás)
  useEffect(() => {
    if (texto === q) return
    const t = setTimeout(() => setParams(texto ? { q: texto } : {}, { replace: true }), 300)
    return () => clearTimeout(t)
  }, [texto, q, setParams])

  const lotes = useLotes(q, pagina)
  const filas = lotes.data?.content ?? SIN_FILAS
  const table = useTable({ features, columns: columnas, data: filas })
  const totalPaginas = lotes.data?.totalPages ?? 0
  const irA = (p: number) => setParams({ ...(q ? { q } : {}), pagina: String(p) })

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold">Lotes de campo</h1>
          <p className="text-sm text-muted-foreground">Registrados con la app de compras. Solo lectura.</p>
        </div>
        <search className="relative w-full sm:w-72">
          <Label htmlFor="buscar-lotes" className="sr-only">
            Buscar lotes
          </Label>
          <MagnifyingGlassIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="buscar-lotes"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Código, zona o agricultor"
            className="pl-8"
          />
        </search>
      </header>

      <Card className="py-0">
        {lotes.isPending ? (
          <div className="px-4">
            <Cargando />
          </div>
        ) : lotes.isError ? (
          <div className="p-4">
            <ErrorEstado error={lotes.error} reintentar={() => void lotes.refetch()} />
          </div>
        ) : filas.length === 0 ? (
          <Vacio texto={q ? `No hay lotes que coincidan con "${q}".` : "Todavía no hay lotes registrados."} />
        ) : (
          <RegionTabla titulo={q ? `Lotes de campo que coinciden con "${q}"` : "Lotes de campo"}>
            <TableHeader>
              {table.getHeaderGroups().map((g) => (
                <TableRow key={g.id} className="hover:bg-transparent">
                  {g.headers.map((h) => (
                    <TableHead
                      key={h.id}
                      scope="col"
                      className="h-8 px-3 text-xs font-semibold text-muted-foreground"
                    >
                      {h.isPlaceholder ? null : <table.FlexRender header={h} />}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((fila) => (
                // Clic en toda la fila con el mouse; con teclado se usa el enlace del código del lote
                <TableRow
                  key={fila.id}
                  onClick={() => navegar(`/lotes/${fila.original.id}`)}
                  className="cursor-pointer hover:bg-accent"
                >
                  {fila.getAllCells().map((celda, i) => {
                    const etiqueta = String(celda.column.columnDef.header ?? "")
                    return i === 0 ? (
                      <TableHead key={celda.id} scope="row" className="h-auto px-3 py-1.5">
                        <table.FlexRender cell={celda} />
                      </TableHead>
                    ) : (
                      <TableCell key={celda.id} data-label={etiqueta} className="px-3 py-1.5">
                        <table.FlexRender cell={celda} />
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </RegionTabla>
        )}
      </Card>

      {totalPaginas > 1 ? (
        <nav aria-label="Paginación" className="flex items-center justify-end gap-3">
          <Button variant="outline" disabled={pagina === 0} onClick={() => irA(pagina - 1)}>
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground cifra">
            Página {pagina + 1} de {totalPaginas}
          </span>
          <Button variant="outline" disabled={pagina + 1 >= totalPaginas} onClick={() => irA(pagina + 1)}>
            Siguiente
          </Button>
        </nav>
      ) : null}
    </div>
  )
}
