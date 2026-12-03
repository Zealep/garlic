import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Tarjeta({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("rounded-tarjeta border-borde bg-superficie border p-5", className)} {...props} />
  );
}

export function TituloTarjeta({ children, accion }: { children: ReactNode; accion?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-4">
      <h2 className="text-lg font-bold">{children}</h2>
      {accion}
    </div>
  );
}

/** Cifra destacada (KPI). */
export function Kpi({
  etiqueta,
  valor,
  destacado,
}: {
  etiqueta: string;
  valor: ReactNode;
  destacado?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-control border-borde bg-superficie border px-4 py-3",
        destacado && "border-primario/30 bg-primario-suave",
      )}
    >
      <dt className="text-tinta-suave text-sm">{etiqueta}</dt>
      <dd className="cifra font-titulo text-xl font-bold">{valor}</dd>
    </div>
  );
}
