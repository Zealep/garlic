import { Link } from "react-router";
import { ErrorEstado, Cargando, Vacio } from "@/components/ui/Estados";
import { Insignia } from "@/components/ui/Insignia";
import { Tarjeta, TituloTarjeta } from "@/components/ui/Tarjeta";
import { useSesion } from "@/features/auth/acceso";
import { usePendientesPago } from "@/features/lotes/consultas";
import { ESTADO_PAGO } from "@/features/lotes/estadoPago";
import { soles } from "@/lib/formato";

export function InicioPage() {
  const s = useSesion();
  const pendientes = usePendientesPago();
  const nombre = s.estado === "activa" ? s.usuario.nombres : "";

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-extrabold">Hola, {nombre}</h1>
        <p className="text-tinta-suave">
          Resumen de la compra en campo. Los módulos de planta llegan en las próximas entregas.
        </p>
      </header>

      <Tarjeta>
        <TituloTarjeta
          accion={
            <Link to="/lotes" className="text-primario font-semibold underline">
              Ver lotes
            </Link>
          }
        >
          Pendientes de pago
        </TituloTarjeta>
        {pendientes.isPending ? (
          <Cargando />
        ) : pendientes.isError ? (
          <ErrorEstado error={pendientes.error} reintentar={() => void pendientes.refetch()} />
        ) : pendientes.data.length === 0 ? (
          <Vacio texto="No hay lotes con saldo pendiente." />
        ) : (
          <ul className="divide-borde divide-y">
            {pendientes.data.map((p) => {
              const estado = p.estadoPago ? ESTADO_PAGO[p.estadoPago] : null;
              return (
                <li key={p.loteId}>
                  <Link
                    to={`/lotes/${p.loteId}`}
                    className="rounded-control hover:bg-superficie-alt flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 px-2 py-2"
                  >
                    <span className="font-titulo font-bold">{p.loteCodigo}</span>
                    <span className="text-tinta-suave min-w-0 flex-1 truncate">
                      {p.agricultor} · {p.zona}
                    </span>
                    {estado && <Insignia tono={estado.tono}>{estado.texto}</Insignia>}
                    <span className="cifra font-semibold">Saldo {soles(p.saldo)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
