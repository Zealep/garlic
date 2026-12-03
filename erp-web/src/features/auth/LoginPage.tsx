import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation } from "react-router";
import { z } from "zod";
import { mensajeDeError } from "@/api/errores";
import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { entrar, useSesion } from "./acceso";

const esquema = z.object({
  dni: z
    .string()
    .trim()
    .regex(/^\d{8}$/, "El DNI tiene 8 dígitos"),
  clave: z.string().min(1, "Ingrese su contraseña"),
});
type Datos = z.infer<typeof esquema>;

export function LoginPage() {
  const s = useSesion();
  const ubicacion = useLocation();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({ resolver: zodResolver(esquema) });

  if (s.estado === "activa") {
    const destino = (ubicacion.state as { desde?: string } | null)?.desde ?? "/";
    return <Navigate to={destino} replace />;
  }

  const enviar = handleSubmit(async ({ dni, clave }) => {
    setError(null);
    try {
      await entrar(dni, clave);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  });

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <div className="rounded-panel border-borde bg-superficie w-full max-w-md border p-8 shadow-[0_8px_30px_rgb(11_69_33/0.08)]">
        <img src="/marca/logo-color.png" alt="Agroexportadora Guadalupe" className="mb-6 h-12 w-auto" />
        <h1 className="text-2xl font-extrabold">ERP Guadalupe</h1>
        <p className="text-tinta-suave mb-6">Entre con el mismo DNI y contraseña de la app de compras.</p>
        <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
          <Campo
            etiqueta="DNI"
            inputMode="numeric"
            autoComplete="username"
            maxLength={8}
            error={errors.dni?.message}
            {...register("dni")}
          />
          <Campo
            etiqueta="Contraseña"
            type="password"
            autoComplete="current-password"
            error={errors.clave?.message}
            {...register("clave")}
          />
          {error && (
            <p role="alert" className="rounded-control bg-error/5 text-error p-3">
              {error}
            </p>
          )}
          <Boton type="submit" cargando={isSubmitting}>
            Entrar
          </Boton>
        </form>
      </div>
    </main>
  );
}
