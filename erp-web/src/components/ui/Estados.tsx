import { WarningCircle } from "@phosphor-icons/react";
import { mensajeDeError } from "@/api/errores";
import { Boton } from "./Boton";

export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return (
    <div role="status" className="text-tinta-suave flex items-center gap-3 py-10">
      <span
        className="border-primario size-5 animate-spin rounded-full border-2 border-t-transparent"
        aria-hidden
      />
      {texto}
    </div>
  );
}

export function Vacio({ texto }: { texto: string }) {
  return <p className="text-tinta-suave py-10 text-center">{texto}</p>;
}

export function ErrorEstado({ error, reintentar }: { error: unknown; reintentar?: () => void }) {
  return (
    <div role="alert" className="rounded-control bg-error/5 text-error flex flex-col items-start gap-3 p-4">
      <p className="flex items-center gap-2">
        <WarningCircle size={20} weight="bold" aria-hidden />
        {mensajeDeError(error)}
      </p>
      {reintentar && (
        <Boton variante="secundario" onClick={reintentar}>
          Reintentar
        </Boton>
      )}
    </div>
  );
}
