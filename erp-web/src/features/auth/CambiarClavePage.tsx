import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { mensajeDeError } from "@/api/errores";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Tarjeta } from "@/components/ui/Tarjeta";
import { cambiarClave, salir, useSesion } from "./acceso";

const esquema = z
  .object({
    actual: z.string().min(1, "Ingrese su contraseña actual"),
    nueva: z
      .string()
      .min(8, "Debe tener entre 8 y 72 caracteres")
      .max(72, "Debe tener entre 8 y 72 caracteres"),
    confirmacion: z.string(),
  })
  .refine((d) => d.nueva === d.confirmacion, { path: ["confirmacion"], message: "No coincide con la nueva" })
  .refine((d) => d.nueva !== d.actual, { path: ["nueva"], message: "Debe ser distinta de la actual" });
type Datos = z.infer<typeof esquema>;

export function CambiarClavePage() {
  const s = useSesion();
  const navegar = useNavigate();
  const obligatoria = s.estado === "activa" && s.usuario.debeCambiarClave;
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({ resolver: zodResolver(esquema) });

  const enviar = handleSubmit(async ({ actual, nueva }) => {
    setError(null);
    try {
      await cambiarClave(actual, nueva);
      navegar("/", { replace: true });
    } catch (e) {
      setError(mensajeDeError(e));
    }
  });

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Tarjeta className="w-full max-w-md p-8">
        <h1 className="text-2xl font-extrabold">Cambiar contraseña</h1>
        <p className="text-tinta-suave mb-6">
          {obligatoria
            ? "Su contraseña es temporal. Elija una nueva para continuar."
            : "Elija una contraseña nueva de al menos 8 caracteres."}
        </p>
        <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
          <Campo
            etiqueta="Contraseña actual"
            type="password"
            autoComplete="current-password"
            error={errors.actual?.message}
            {...register("actual")}
          />
          <Campo
            etiqueta="Nueva contraseña"
            type="password"
            autoComplete="new-password"
            error={errors.nueva?.message}
            {...register("nueva")}
          />
          <Campo
            etiqueta="Repita la nueva contraseña"
            type="password"
            autoComplete="new-password"
            error={errors.confirmacion?.message}
            {...register("confirmacion")}
          />
          {error && (
            <p role="alert" className="rounded-control bg-error/5 text-error p-3">
              {error}
            </p>
          )}
          <Boton type="submit" cargando={isSubmitting}>
            Guardar contraseña
          </Boton>
          {obligatoria ? (
            <Boton type="button" variante="fantasma" onClick={() => void salir()}>
              Salir
            </Boton>
          ) : (
            <Boton type="button" variante="fantasma" onClick={() => navegar(-1)}>
              Cancelar
            </Boton>
          )}
        </form>
      </Tarjeta>
    </main>
  );
}
