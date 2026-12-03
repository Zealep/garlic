import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useNavigate } from "react-router"
import { z } from "zod"
import { mensajeDeError } from "@/api/errores"
import { CampoClave } from "@/components/campo-clave"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { cambiarClave, salir, useSesion } from "./acceso"

// Sin "repita la contraseña": el campo tiene "Mostrar" y el navegador puede sugerir una clave segura
// (Modern Web Guidance: autofill-sign-up-form, "Don't double up inputs").
const esquema = z
  .object({
    actual: z.string().min(1, "Ingrese su contraseña actual"),
    nueva: z
      .string()
      .min(8, "Debe tener entre 8 y 72 caracteres")
      .max(72, "Debe tener entre 8 y 72 caracteres"),
  })
  .refine((d) => d.nueva !== d.actual, { path: ["nueva"], message: "Debe ser distinta de la actual" })
type Datos = z.infer<typeof esquema>

export function CambiarClavePage() {
  const s = useSesion()
  const navegar = useNavigate()
  const obligatoria = s.estado === "activa" && s.usuario.debeCambiarClave
  const dni = s.estado === "activa" ? (s.usuario.dni ?? "") : ""
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({ resolver: zodResolver(esquema) })

  const enviar = handleSubmit(async ({ actual, nueva }) => {
    setError(null)
    try {
      await cambiarClave(actual, nueva)
      navegar("/", { replace: true })
    } catch (e) {
      setError(mensajeDeError(e))
    }
  })

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-sm [--card-spacing:--spacing(6)]">
        <CardHeader>
          <CardTitle className="font-heading text-xl font-extrabold">Cambiar contraseña</CardTitle>
          <CardDescription>
            {obligatoria
              ? "Su contraseña es temporal. Elija una nueva para continuar."
              : "Elija una contraseña nueva de al menos 8 caracteres."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={enviar} noValidate>
            {/* El gestor de contraseñas asocia la clave nueva a este usuario */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              value={dni}
              readOnly
              tabIndex={-1}
              aria-hidden
              className="sr-only"
            />
            <FieldGroup>
              <CampoClave
                id="current-password"
                etiqueta="Contraseña actual"
                autoComplete="current-password"
                enterKeyHint="next"
                error={errors.actual?.message}
                {...register("actual")}
              />
              <CampoClave
                id="new-password"
                etiqueta="Nueva contraseña"
                autoComplete="new-password"
                enterKeyHint="done"
                minLength={8}
                maxLength={72}
                ayuda="Entre 8 y 72 caracteres, distinta de la actual."
                error={errors.nueva?.message}
                {...register("nueva")}
              />
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
                {isSubmitting ? <Spinner etiqueta="Guardando" /> : null}
                Guardar contraseña
              </Button>
              {obligatoria ? (
                <Button type="button" variant="ghost" onClick={() => void salir()}>
                  Salir
                </Button>
              ) : (
                <Button type="button" variant="ghost" onClick={() => navegar(-1)}>
                  Cancelar
                </Button>
              )}
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
