import { MagnifyingGlassIcon } from "@phosphor-icons/react/dist/csr/MagnifyingGlass"
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus"
import { useEffect, useRef, useState } from "react"
import { Navigate, NavLink, useParams } from "react-router"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { RegionTabla } from "@/components/tabla-datos"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PERMISO, usePermiso } from "@/features/auth/permisos"
import { cn } from "@/lib/utils"
import { useCambiarEstado, useCatalogo, useCultivos, type FilaCatalogo } from "./consultas"
import { CATALOGOS, catalogoPorSlug, type Campo, type DefinicionCatalogo } from "./definiciones"
import { FormularioCatalogo } from "./FormularioCatalogo"

/** Catálogos de planta (E2): un catálogo por ruta, `/catalogos-planta/<slug>`. */
export function CatalogosPlantaPage() {
  const { catalogo } = useParams()
  const def = catalogoPorSlug(catalogo)
  if (!def) return <Navigate to={"/catalogos-planta/plantas"} replace />
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-extrabold">Catálogos de planta</h1>
        <p className="text-muted-foreground">
          Lo que se produce, cómo se empaca, qué se pierde y con qué se trabaja. Lo nuevo aparece al instante
          en los registros de planta.
        </p>
      </header>
      <NavegacionCatalogos actual={def.slug} />
      {/* key: al cambiar de catálogo se reinicia la búsqueda y el panel */}
      <Catalogo key={def.slug} def={def} />
    </div>
  )
}

/**
 * Cada catálogo es una página (se puede enlazar y volver atrás), así que es navegación con enlaces y
 * `aria-current`, no un tablist (Modern Web Guidance "tabs"). Una sola fila que se desplaza si no cabe.
 */
function NavegacionCatalogos({ actual }: { actual: string }) {
  const lista = useRef<HTMLUListElement>(null)
  // El catálogo actual siempre a la vista (al entrar por enlace o en pantallas angostas)
  useEffect(() => {
    lista.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [actual])
  return (
    <nav aria-label="Catálogos de planta" className="-mx-1 [scrollbar-width:thin] overflow-x-auto border-b">
      <ul ref={lista} className="flex w-max gap-1 px-1">
        {CATALOGOS.map((c) => (
          <li key={c.slug} className="flex-none">
            <NavLink
              to={`/catalogos-planta/${c.slug}`}
              className={({ isActive }) =>
                cn(
                  "relative inline-flex h-9 items-center px-3 text-sm whitespace-nowrap text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  // Indicador con forma (no solo color) y sin cambiar el tamaño de la pestaña
                  isActive &&
                    "font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-primary",
                )
              }
            >
              {c.titulo}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Catalogo({ def }: { def: DefinicionCatalogo }) {
  const puedeEditar = usePermiso(PERMISO.plantaCatalogo)
  const [texto, setTexto] = useState("")
  const [q, setQ] = useState("")
  const [verInactivos, setVerInactivos] = useState(false)
  const [editando, setEditando] = useState<{ fila: FilaCatalogo | null } | null>(null)

  // Busca 300 ms después de dejar de escribir
  useEffect(() => {
    const t = setTimeout(() => setQ(texto.trim()), 300)
    return () => clearTimeout(t)
  }, [texto])

  const cultivos = useCultivos()
  const [cultivoElegido, setCultivoElegido] = useState<string | undefined>()
  const listaCultivos = cultivos.data ?? []
  const cultivoId =
    cultivoElegido ?? (listaCultivos.find((c) => c.codigo === "AJO") ?? listaCultivos[0])?.id ?? undefined

  const consulta = useCatalogo(def, q)
  const cambiarEstado = useCambiarEstado(def)
  const todas = (consulta.data?.content ?? []).filter((f) => !def.porCultivo || f.cultivoId === cultivoId)
  const inactivos = todas.filter((f) => f.activo === false).length
  const filas = verInactivos ? todas : todas.filter((f) => f.activo !== false)
  const columnas = def.campos.filter((c) => c.nombre !== "todos")
  const articulo = def.femenino ? "Nueva" : "Nuevo"

  return (
    <section aria-labelledby={`titulo-${def.slug}`} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={`titulo-${def.slug}`} className="font-heading text-base font-bold">
            {def.titulo}
          </h2>
          <p className="text-muted-foreground">{def.descripcion}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {def.porCultivo && listaCultivos.length > 1 ? (
            <>
              <Label htmlFor="cultivo" className="sr-only">
                Cultivo
              </Label>
              <NativeSelect
                id="cultivo"
                value={cultivoId}
                onChange={(e) => setCultivoElegido(e.target.value)}
              >
                {listaCultivos.map((c) => (
                  <NativeSelectOption key={c.id} value={c.id}>
                    {c.nombre}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </>
          ) : null}
          <search className="relative">
            <Label htmlFor={`buscar-${def.slug}`} className="sr-only">
              Buscar en {def.titulo.toLowerCase()}
            </Label>
            <MagnifyingGlassIcon
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              id={`buscar-${def.slug}`}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={def.persona ? "Nombre o documento" : "Código o nombre"}
              className="w-52 pl-8"
            />
          </search>
          {puedeEditar ? (
            <Button onClick={() => setEditando({ fila: null })} disabled={def.porCultivo && !cultivoId}>
              <PlusIcon aria-hidden />
              {articulo} {def.singular}
            </Button>
          ) : null}
        </div>
      </div>

      {inactivos > 0 ? (
        <Label className="self-start font-normal">
          <Checkbox checked={verInactivos} onCheckedChange={(v) => setVerInactivos(v === true)} />
          Mostrar inactivos ({inactivos})
        </Label>
      ) : null}

      {cambiarEstado.isError ? <ErrorEstado error={cambiarEstado.error} /> : null}

      <Card className="py-0">
        {consulta.isPending || cultivos.isPending ? (
          <div className="px-4">
            <Cargando />
          </div>
        ) : consulta.isError ? (
          <div className="p-4">
            <ErrorEstado error={consulta.error} reintentar={() => void consulta.refetch()} />
          </div>
        ) : filas.length === 0 ? (
          <Vacio
            texto={
              q ? `No hay resultados para "${q}".` : `Todavía no hay ${def.titulo.toLowerCase()} registrados.`
            }
          />
        ) : (
          <RegionTabla titulo={def.titulo}>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {(def.persona
                  ? ["Nombres", "Documento", "Teléfono"]
                  : ["Código", "Nombre", ...columnas.map((c) => c.etiqueta)]
                ).map((t) => (
                  <TableHead
                    key={t}
                    scope="col"
                    className="h-8 px-3 text-xs font-semibold text-muted-foreground"
                  >
                    {t}
                  </TableHead>
                ))}
                <TableHead scope="col" className="h-8 px-3 text-xs font-semibold text-muted-foreground">
                  <span className="sr-only">Estado y acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((f) => (
                <TableRow key={f.id} className={f.activo === false ? "text-muted-foreground" : undefined}>
                  {def.persona ? (
                    <>
                      <TableHead scope="row" className="h-auto px-3 py-1.5 font-medium">
                        {f.persona?.nombres}
                      </TableHead>
                      <TableCell data-label="Documento" className="px-3 py-1.5 cifra">
                        {f.persona?.tipoDocumento} {f.persona?.numeroDocumento}
                      </TableCell>
                      <TableCell data-label="Teléfono" className="px-3 py-1.5 cifra">
                        {f.persona?.telefono || "—"}
                      </TableCell>
                    </>
                  ) : (
                    <>
                      <TableHead scope="row" className="h-auto px-3 py-1.5 font-mono text-xs font-medium">
                        {f.codigo}
                      </TableHead>
                      <TableCell data-label="Nombre" className="px-3 py-1.5 font-medium">
                        {f.nombre}
                      </TableCell>
                      {columnas.map((c) => (
                        <TableCell key={c.nombre} data-label={c.etiqueta} className="px-3 py-1.5">
                          {mostrar(c, f)}
                        </TableCell>
                      ))}
                    </>
                  )}
                  <TableCell data-label="Acciones" className="px-3 py-1.5">
                    <div className="flex items-center justify-end gap-1">
                      {f.activo === false ? <Badge variant="secondary">Inactivo</Badge> : null}
                      {puedeEditar ? (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditando({ fila: f })}
                            aria-label={`Editar ${nombreDe(f)}`}
                          >
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={cambiarEstado.isPending}
                            onClick={() => cambiarEstado.mutate({ id: f.id, activar: f.activo === false })}
                            aria-label={`${f.activo === false ? "Activar" : "Desactivar"} ${nombreDe(f)}`}
                          >
                            {f.activo === false ? "Activar" : "Desactivar"}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </RegionTabla>
        )}
      </Card>

      <Sheet open={editando !== null} onOpenChange={(abierto) => (abierto ? null : setEditando(null))}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-heading text-base font-bold">
              {editando?.fila ? `Editar ${def.singular}` : `${articulo} ${def.singular}`}
            </SheetTitle>
            <SheetDescription>{def.descripcion}</SheetDescription>
          </SheetHeader>
          {editando ? (
            <FormularioCatalogo
              key={editando.fila?.id ?? "nuevo"}
              def={def}
              fila={editando.fila}
              cultivoId={editando.fila?.cultivoId ?? cultivoId}
              alTerminar={() => setEditando(null)}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  )
}

const nombreDe = (f: FilaCatalogo) => f.persona?.nombres ?? f.nombre ?? f.codigo ?? ""

function mostrar(c: Campo, f: FilaCatalogo): string {
  const v = f[c.nombre]
  switch (c.tipo) {
    case "siNo":
      return v === true ? "Sí" : "No"
    case "opciones":
      return c.opciones.find((o) => o.valor === v)?.texto ?? "—"
    case "numero":
      return typeof v === "number"
        ? `${new Intl.NumberFormat("es-PE", { maximumFractionDigits: c.decimales }).format(v)}${c.sufijo ? ` ${c.sufijo}` : ""}`
        : "—"
    case "rangos": {
      if (f.todos === true) return "Todos los calibres"
      const rangos = (v as { dimension?: string; minMm?: number; maxMm?: number }[] | undefined) ?? []
      if (rangos.length === 0) return "—"
      return rangos
        .map(
          (r) =>
            `${r.dimension ? `${r.dimension} ` : ""}${r.minMm}${r.maxMm != null ? `–${r.maxMm}` : " a más"} mm`,
        )
        .join(" · ")
    }
    default:
      return typeof v === "string" && v ? v : "—"
  }
}
