import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variante = "primario" | "secundario" | "fantasma";

const estilos: Record<Variante, string> = {
  primario: "bg-primario text-white hover:bg-primario-oscuro disabled:bg-primario/50",
  secundario: "border border-borde bg-superficie text-tinta hover:bg-superficie-alt disabled:opacity-60",
  fantasma: "text-tinta-suave hover:bg-superficie-alt hover:text-tinta disabled:opacity-60",
};

/** Botón con objetivo táctil de 48 px (uso en tablet de planta). */
export function Boton({
  variante = "primario",
  cargando = false,
  className,
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; cargando?: boolean }) {
  return (
    <button
      className={cn(
        "rounded-control inline-flex min-h-12 items-center justify-center gap-2 px-5 font-semibold transition-colors duration-200 disabled:cursor-not-allowed",
        estilos[variante],
        className,
      )}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      {...props}
    >
      {cargando && (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      )}
      {children}
    </button>
  );
}
