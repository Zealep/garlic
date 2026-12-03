import { MagnifyingGlass } from "@phosphor-icons/react";
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import type { LoteResponse } from "@/api/tipos";
import { Boton } from "@/components/ui/Boton";
import { Cargando, ErrorEstado, Vacio } from "@/components/ui/Estados";
import { Insignia } from "@/components/ui/Insignia";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { fecha } from "@/lib/formato";
import { useLotes } from "./consultas";

const features = tableFeatures({});
const columna = createColumnHelper<typeof features, LoteResponse>();
const columnas = columna.columns([
  columna.accessor("codigo", {
    header: "Lote",
    cell: (c) => <span className="font-titulo font-bold whitespace-nowrap">{c.getValue()}</span>,
  }),
  columna.accessor((l) => l.agricultor?.nombres, { id: "agricultor", header: "Agricultor" }),
  columna.accessor("zona", { header: "Zona" }),
  columna.accessor((l) => l.variedad?.nombre, { id: "variedad", header: "Variedad" }),
  columna.accessor((l) => l.campania?.nombre ?? l.campania?.codigo, { id: "campania", header: "Campaña" }),
  columna.accessor("fechaCorte", { header: "Corte", cell: (c) => fecha(c.getValue()) }),
  columna.accessor("estado", {
    header: "Estado",
    cell: (c) =>
      c.getValue() === "ANULADO" ? (
        <Insignia tono="error">Anulado</Insignia>
      ) : (
        <Insignia tono="ok">Activo</Insignia>
      ),
  }),
]);
const SIN_FILAS: LoteResponse[] = [];

export function LotesPage() {
  const navegar = useNavigate();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const pagina = Number(params.get("pagina") ?? "0") || 0;
  const [texto, setTexto] = useState(q);

  // Busca 300 ms después de dejar de escribir (q en la URL: se puede compartir y volver atrás)
  useEffect(() => {
    if (texto === q) return;
    const t = setTimeout(() => setParams(texto ? { q: texto } : {}, { replace: true }), 300);
    return () => clearTimeout(t);
  }, [texto, q, setParams]);

  const lotes = useLotes(q, pagina);
  const filas = lotes.data?.content ?? SIN_FILAS;
  const table = useTable({ features, columns: columnas, data: filas });
  const totalPaginas = lotes.data?.totalPages ?? 0;
  const irA = (p: number) => setParams({ ...(q ? { q } : {}), pagina: String(p) });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Lotes de campo</h1>
          <p className="text-tinta-suave">Registrados con la app de compras. Solo lectura.</p>
        </div>
        <label className="relative w-full sm:w-80">
          <span className="sr-only">Buscar lotes</span>
          <MagnifyingGlass
            size={20}
            className="text-tinta-suave absolute top-1/2 left-4 -translate-y-1/2"
            aria-hidden
          />
          <input
            type="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Código, zona o agricultor"
            className="rounded-control border-borde bg-superficie focus:border-primario focus:ring-primario/20 min-h-12 w-full border pr-4 pl-11 outline-none focus:ring-2"
          />
        </label>
      </header>

      <Tarjeta className="overflow-hidden p-0">
        {lotes.isPending ? (
          <div className="px-5">
            <Cargando />
          </div>
        ) : lotes.isError ? (
          <div className="p-5">
            <ErrorEstado error={lotes.error} reintentar={() => void lotes.refetch()} />
          </div>
        ) : filas.length === 0 ? (
          <Vacio texto={q ? `No hay lotes que coincidan con "${q}".` : "Todavía no hay lotes registrados."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-superficie-alt text-tinta-suave text-sm">
                {table.getHeaderGroups().map((g) => (
                  <tr key={g.id}>
                    {g.headers.map((h) => (
                      <th key={h.id} scope="col" className="px-5 py-3 font-semibold">
                        {h.isPlaceholder ? null : <table.FlexRender header={h} />}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-borde divide-y">
                {table.getRowModel().rows.map((fila) => (
                  <tr
                    key={fila.id}
                    tabIndex={0}
                    onClick={() => navegar(`/lotes/${fila.original.id}`)}
                    onKeyDown={(e) => e.key === "Enter" && navegar(`/lotes/${fila.original.id}`)}
                    className="hover:bg-primario-suave/60 focus-visible:bg-primario-suave h-14 cursor-pointer"
                  >
                    {fila.getAllCells().map((celda) => (
                      <td key={celda.id} className="px-5 py-2">
                        <table.FlexRender cell={celda} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      {totalPaginas > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-end gap-3">
          <Boton variante="secundario" disabled={pagina === 0} onClick={() => irA(pagina - 1)}>
            Anterior
          </Boton>
          <span className="cifra text-tinta-suave text-sm">
            Página {pagina + 1} de {totalPaginas}
          </span>
          <Boton variante="secundario" disabled={pagina + 1 >= totalPaginas} onClick={() => irA(pagina + 1)}>
            Siguiente
          </Boton>
        </nav>
      )}
    </div>
  );
}
