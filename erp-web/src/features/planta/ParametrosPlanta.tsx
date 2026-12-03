import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import type { ParametroPlantaResponse } from "@/api/tipos"
import { Cargando, ErrorEstado } from "@/components/estados"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useGuardarParametros, useParametrosPlanta } from "./consultas"

const pct = z
  .string()
  .trim()
  .regex(/^\d{1,3}([.,]\d{1,2})?$/, "Porcentaje con hasta 2 decimales")
  .refine((v) => Number(v.replace(",", ".")) <= 100, "Máximo 100")
const esquema = z.object({
  toleranciaRecepcionPct: pct,
  toleranciaCuadrePct: pct,
  rendimientoMinPct: pct,
  rendimientoMaxPct: pct,
})
type Valores = z.infer<typeof esquema>
const CAMPOS: { clave: keyof Valores; texto: string }[] = [
  { clave: "toleranciaRecepcionPct", texto: "Tolerancia de recepción (±%)" },
  { clave: "toleranciaCuadrePct", texto: "Tolerancia de cuadre (%)" },
  { clave: "rendimientoMinPct", texto: "Rendimiento mínimo (%)" },
  { clave: "rendimientoMaxPct", texto: "Rendimiento máximo (%)" },
]

/** Parámetros de planta por cultivo (permiso planta.parametro.editar). */
export function ParametrosPlanta() {
  const parametros = useParametrosPlanta()
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="py-4">
        <CardTitle>
          <h2 className="font-heading text-base font-bold">Parámetros de planta</h2>
        </CardTitle>
        <p className="text-muted-foreground">
          La tolerancia de recepción resalta las cargas cuyo peso en planta difiere del de campo.
        </p>
      </CardHeader>
      {parametros.isPending ? (
        <div className="px-4 pb-4">
          <Cargando />
        </div>
      ) : parametros.isError ? (
        <div className="px-4 pb-4">
          <ErrorEstado error={parametros.error} reintentar={() => void parametros.refetch()} />
        </div>
      ) : (
        <div className="divide-y border-t">
          {parametros.data.map((p) => (
            <FormularioParametros key={p.cultivoId} parametro={p} />
          ))}
        </div>
      )}
    </Card>
  )
}

function FormularioParametros({ parametro }: { parametro: ParametroPlantaResponse }) {
  const guardar = useGuardarParametros()
  const id = parametro.cultivoId ?? ""
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    defaultValues: {
      toleranciaRecepcionPct: String(parametro.toleranciaRecepcionPct ?? ""),
      toleranciaCuadrePct: String(parametro.toleranciaCuadrePct ?? ""),
      rendimientoMinPct: String(parametro.rendimientoMinPct ?? ""),
      rendimientoMaxPct: String(parametro.rendimientoMaxPct ?? ""),
    },
  })
  const enviar = handleSubmit((v) => {
    const n = (s: string) => Number(s.replace(",", "."))
    guardar.mutate(
      {
        cultivoId: id,
        body: {
          toleranciaRecepcionPct: n(v.toleranciaRecepcionPct),
          toleranciaCuadrePct: n(v.toleranciaCuadrePct),
          rendimientoMinPct: n(v.rendimientoMinPct),
          rendimientoMaxPct: n(v.rendimientoMaxPct),
        },
      },
      { onSuccess: () => reset(v) },
    )
  })
  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-3 p-4" aria-label={`Parámetros de ${parametro.cultivo}`}>
      <h3 className="font-medium">{parametro.cultivo}</h3>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {CAMPOS.map((c) => (
          <Field key={c.clave} data-invalid={!!errors[c.clave]}>
            <FieldLabel htmlFor={`${id}-${c.clave}`}>{c.texto}</FieldLabel>
            <Input
              id={`${id}-${c.clave}`}
              inputMode="decimal"
              autoComplete="off"
              aria-invalid={!!errors[c.clave]}
              {...register(c.clave)}
            />
            {errors[c.clave] ? <FieldError>{errors[c.clave]?.message}</FieldError> : null}
          </Field>
        ))}
      </div>
      {guardar.isError ? <ErrorEstado error={guardar.error} /> : null}
      <div className="flex items-center justify-end gap-3">
        {guardar.isSuccess && !isDirty ? (
          <p role="status" className="text-muted-foreground">
            Guardado
          </p>
        ) : null}
        <Button type="submit" size="sm" disabled={!isDirty || guardar.isPending}>
          {guardar.isPending ? <Spinner /> : null}
          Guardar parámetros
        </Button>
      </div>
    </form>
  )
}
