import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Navigate, useLocation } from "react-router"
import { z } from "zod"
import { mensajeDeError } from "@/api/errores"
import { CampoClave } from "@/components/campo-clave"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { entrar, useSesion } from "./acceso"

const esquema = z.object({
  dni: z
    .string()
    .trim()
    .regex(/^\d{8}$/, "El DNI tiene 8 dígitos"),
  clave: z.string().min(1, "Ingrese su contraseña"),
})
type Datos = z.infer<typeof esquema>

export function LoginPage() {
  const s = useSesion()
  const ubicacion = useLocation()
  const [error, setError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Datos>({ resolver: zodResolver(esquema) })

  if (s.estado === "activa") {
    const destino = (ubicacion.state as { desde?: string } | null)?.desde ?? "/"
    return <Navigate to={destino} replace />
  }

  const enviar = handleSubmit(async ({ dni, clave }) => {
    setError(null)
    try {
      await entrar(dni, clave)
    } catch (e) {
      setError(mensajeDeError(e))
    }
  })

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Card className="w-full max-w-sm shadow-[0_8px_30px_rgb(11_69_33/0.08)] [--card-spacing:--spacing(6)]">
        <CardHeader>
          <img src="/marca/logo-color.png" alt="Agroexportadora Guadalupe" className="mb-3 h-9 w-auto" />
          <CardTitle className="font-heading text-xl font-extrabold">ERP Guadalupe</CardTitle>
          <CardDescription>Entre con el mismo DNI y contraseña de la app de compras.</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Campos con id y autocomplete estables: el gestor de contraseñas los reconoce (autofill) */}
          <form onSubmit={enviar} noValidate>
            <FieldGroup>
              <Field data-invalid={errors.dni ? true : undefined}>
                <FieldLabel htmlFor="dni">DNI</FieldLabel>
                <Input
                  id="dni"
                  inputMode="numeric"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  maxLength={8}
                  required
                  aria-invalid={errors.dni ? true : undefined}
                  {...register("dni")}
                />
                <FieldError>{errors.dni?.message}</FieldError>
              </Field>
              <CampoClave
                id="current-password"
                etiqueta="Contraseña"
                autoComplete="current-password"
                enterKeyHint="done"
                error={errors.clave?.message}
                {...register("clave")}
              />
              {error ? (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <Button type="submit" disabled={isSubmitting} aria-busy={isSubmitting || undefined}>
                {isSubmitting ? <Spinner etiqueta="Entrando" /> : null}
                Entrar
              </Button>
              <p className="text-sm text-muted-foreground">
                ¿Olvidó su contraseña? Pida al administrador que se la restablezca.
              </p>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
