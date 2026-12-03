import { forwardRef, useId, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Input con etiqueta visible siempre, ayuda debajo y error junto al campo (MASTER.md, formularios). */
export const Campo = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; error?: string; ayuda?: string }
>(function Campo({ etiqueta, error, ayuda, className, id, ...props }, ref) {
  const generado = useId();
  const idCampo = id ?? generado;
  const idAyuda = `${idCampo}-ayuda`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-sm font-medium">
        {etiqueta}
      </label>
      <input
        ref={ref}
        id={idCampo}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? idAyuda : undefined}
        className={cn(
          "rounded-control border-borde bg-superficie focus:border-primario focus:ring-primario/20 min-h-12 border px-4 text-base transition-colors outline-none focus:ring-2",
          error && "border-error focus:border-error focus:ring-error/20",
          className,
        )}
        {...props}
      />
      {(error || ayuda) && (
        <p id={idAyuda} className={cn("text-sm", error ? "text-error" : "text-tinta-suave")}>
          {error ?? ayuda}
        </p>
      )}
    </div>
  );
});
