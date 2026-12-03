import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tono = "neutro" | "ok" | "aviso" | "error";
const tonos: Record<Tono, string> = {
  neutro: "bg-superficie-alt text-tinta",
  ok: "bg-secundario-suave text-primario-oscuro",
  aviso: "bg-acento-suave text-tinta",
  error: "bg-error/10 text-error",
};

/** Estado con texto (nunca solo color). */
export function Insignia({ tono = "neutro", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-medium", tonos[tono])}
    >
      {children}
    </span>
  );
}
