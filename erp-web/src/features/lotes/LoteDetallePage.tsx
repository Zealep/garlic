import { ArrowLeft } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router";
import type { CompraLoteResponse, LoteResponse } from "@/api/tipos";
import { Cargando, ErrorEstado, Vacio } from "@/components/ui/Estados";
import { Insignia } from "@/components/ui/Insignia";
import { Kpi, Tarjeta, TituloTarjeta } from "@/components/ui/Tarjeta";
import { entero, fecha, kg, soles, solesPorKg } from "@/lib/formato";
import { useCompraLote, useLote } from "./consultas";
import { ESTADO_PAGO } from "./estadoPago";

export function LoteDetallePage() {
  const { id = "" } = useParams();
  const lote = useLote(id);
  const compra = useCompraLote(id);

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/lotes"
        className="text-primario inline-flex min-h-12 items-center gap-2 self-start font-semibold"
      >
        <ArrowLeft size={20} weight="bold" aria-hidden />
        Lotes de campo
      </Link>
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
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-tinta-suave text-sm">{etiqueta}</dt>
      <dd className="font-medium">{children || "—"}</dd>
    </div>
  );
}

function DatosLote({ lote }: { lote: LoteResponse }) {
  return (
    <Tarjeta>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-extrabold">{lote.codigo}</h1>
        {lote.estado === "ANULADO" ? (
          <Insignia tono="error">Anulado</Insignia>
        ) : (
          <Insignia tono="ok">Activo</Insignia>
        )}
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        {lote.mapsUrl && (
          <Dato etiqueta="Ubicación">
            <a href={lote.mapsUrl} target="_blank" rel="noreferrer" className="text-primario underline">
              Ver en el mapa
            </a>
          </Dato>
        )}
      </dl>
    </Tarjeta>
  );
}

/** Todo viene calculado por el servidor (CalculoCompra): aquí no se recalcula nada. */
function Compra({ compra }: { compra: CompraLoteResponse }) {
  const r = compra.resumen;
  const estado = r?.estadoPago ? ESTADO_PAGO[r.estadoPago] : null;
  const cargas = compra.cargas ?? [];
  const gastos = compra.gastos ?? [];
  const pagos = compra.pagos ?? [];
  const f = compra.fijacion;

  return (
    <>
      <Tarjeta>
        <TituloTarjeta accion={estado && <Insignia tono={estado.tono}>{estado.texto}</Insignia>}>
          Balance de la compra
        </TituloTarjeta>
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4" data-testid="resumen-compra">
          <Kpi etiqueta="Kg netos" valor={<span data-campo="kgNetos">{kg(r?.kgNetos)}</span>} />
          <Kpi etiqueta="Total materia prima" valor={<span data-campo="totalMp">{soles(r?.totalMp)}</span>} />
          <Kpi etiqueta="Pagado" valor={<span data-campo="totalPagado">{soles(r?.totalPagado)}</span>} />
          <Kpi etiqueta="Saldo" destacado valor={<span data-campo="saldo">{soles(r?.saldo)}</span>} />
          <Kpi
            etiqueta="Gastos vinculados"
            valor={<span data-campo="gastosVinculados">{soles(r?.gastosVinculados)}</span>}
          />
          <Kpi
            etiqueta="Costo puesto en packing"
            valor={<span data-campo="costoPacking">{soles(r?.costoPacking)}</span>}
          />
          <Kpi etiqueta="C.U. materia prima" valor={<span data-campo="cuMp">{solesPorKg(r?.cuMp)}</span>} />
          <Kpi
            etiqueta="C.U. puesto en packing"
            destacado
            valor={<span data-campo="cuPacking">{solesPorKg(r?.cuPacking, 2)}</span>}
          />
        </dl>
      </Tarjeta>

      <Tarjeta>
        <TituloTarjeta>Fijación de precio</TituloTarjeta>
        {!f ? (
          <Vacio texto="Sin precio fijado." />
        ) : (
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi etiqueta="Precio técnico" valor={solesPorKg(f.precioTecnico)} />
            <Kpi etiqueta="Gasto de llenado" valor={solesPorKg(f.gastoLlenado)} />
            <Kpi etiqueta="Precio pactado" destacado valor={solesPorKg(f.precioPactado)} />
            <Kpi etiqueta="Fecha del pacto" valor={fecha(f.fechaPacto)} />
          </dl>
        )}
      </Tarjeta>

      <Tabla
        titulo={`Cargas (${cargas.length})`}
        vacio="Sin cargas registradas."
        columnas={["Fecha", "Placa", "Empaques", "Kg", "Destare", "Kg netos", "Precio", "Total"]}
        numericas={[2, 3, 4, 5, 6, 7]}
        filas={cargas.map((c) => [
          fecha(c.fecha),
          c.placa,
          `${entero(c.cantidadEmpaques)} ${c.tipoEmpaque ?? ""}`,
          kg(c.kg),
          kg(c.destareKg),
          kg(c.kgNeto),
          solesPorKg(c.precioKg),
          soles(c.total),
        ])}
        claves={cargas.map((c) => c.id ?? "")}
      />
      <Tabla
        titulo={`Gastos vinculados (${gastos.length})`}
        vacio="Sin gastos vinculados."
        columnas={["Fecha", "Tipo", "Descripción", "Monto"]}
        numericas={[3]}
        filas={gastos.map((g) => [fecha(g.fecha), g.tipoGasto, g.descripcion, soles(g.monto)])}
        claves={gastos.map((g) => g.id ?? "")}
      />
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
    </>
  );
}

function Tabla({
  titulo,
  vacio,
  columnas,
  numericas,
  filas,
  claves,
}: {
  titulo: string;
  vacio: string;
  columnas: string[];
  numericas: number[];
  filas: ReactNode[][];
  claves: string[];
}) {
  const alinear = (i: number) => (numericas.includes(i) ? "cifra text-right whitespace-nowrap" : "");
  return (
    <Tarjeta className="overflow-hidden p-0">
      <div className="px-5 pt-5">
        <TituloTarjeta>{titulo}</TituloTarjeta>
      </div>
      {filas.length === 0 ? (
        <Vacio texto={vacio} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="bg-superficie-alt text-tinta-suave text-sm">
              <tr>
                {columnas.map((c, i) => (
                  <th key={c} scope="col" className={`px-5 py-3 font-semibold ${alinear(i)}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-borde divide-y">
              {filas.map((fila, f) => (
                <tr key={claves[f] || f} className="h-12">
                  {fila.map((celda, i) => (
                    <td key={i} className={`px-5 py-2 ${alinear(i)}`}>
                      {celda || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Tarjeta>
  );
}
