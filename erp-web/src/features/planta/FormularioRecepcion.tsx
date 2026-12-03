import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"
import type { CargaPlanta } from "@/api/tipos"
import { ErrorEstado } from "@/components/estados"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { fecha, kg } from "@/lib/formato"
import { useEmpaquesCampo, useGuardarRecepcion, usePlantas } from "./consultas"

const numero = /^\d+([.,]\d{1,2})?$/
const aNumero = (s: string) => Number(s.replace(",", "."))

const esquema = z
  .object({
    plantaId: z.string().min(1, "Elija la planta"),
    fechaHora: z.string().min(1, "Indique la fecha y hora de llegada"),
    kgBruto: z
      .string()
      .trim()
      .min(1, "Indique el peso de ingreso")
      .regex(numero, "Número con hasta 2 decimales")
      .refine((v) => aNumero(v) > 0, "Indique el peso de ingreso"),
    destareKg: z.string().trim().regex(/^(\d+([.,]\d{1,2})?)?$/, "Número con hasta 2 decimales"),
    cantidadEmpaques: z.string().trim().regex(/^\d{0,6}$/, "Número entero"),
    tipoEmpaqueId: z.string(),
    observacion: z.string().max(1000, "Máximo 1000 caracteres"),
  })
  .refine((v) => !v.destareKg || !numero.test(v.kgBruto) || aNumero(v.destareKg) < aNumero(v.kgBruto), {
    path: ["destareKg"],
    message: "Debe ser menor que el peso de ingreso",
  })
type Valores = z.infer<typeof esquema>

/** `yyyy-mm-ddThh:mm` en la hora local del equipo (para el campo datetime-local). */
function ahoraLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}
function aLocal(iso: string) {
  const d = new Date(iso)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

/** Recibir una carga en planta o corregir su recepción. El servidor calcula netos y diferencia. */
export function FormularioRecepcion({ carga, alTerminar }: { carga: CargaPlanta; alTerminar: () => void }) {
  const plantas = usePlantas()
  const empaques = useEmpaquesCampo()
  const guardar = useGuardarRecepcion()
  const r = carga.recepcion
  const listaPlantas = plantas.data?.content ?? []
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquema),
    values: {
      plantaId: r?.plantaId ?? listaPlantas[0]?.id ?? "",
      fechaHora: r?.fechaHora ? aLocal(r.fechaHora) : ahoraLocal(),
      kgBruto: r?.kgBruto != null ? String(r.kgBruto) : "",
      destareKg: String(r?.destareKg ?? carga.destareKg ?? ""),
      cantidadEmpaques: String(r?.cantidadEmpaques ?? carga.cantidadEmpaques ?? ""),
      tipoEmpaqueId: r?.tipoEmpaqueId ?? carga.tipoEmpaqueId ?? "",
      observacion: r?.observacion ?? "",
    },
    resetOptions: { keepDirtyValues: true },
  })

  const enviar = handleSubmit((v) =>
    guardar.mutate(
      {
        id: r?.id ?? crypto.randomUUID(),
        body: {
          cargaId: carga.cargaId ?? "",
          plantaId: v.plantaId,
          fechaHora: new Date(v.fechaHora).toISOString(),
          kgBruto: aNumero(v.kgBruto),
          destareKg: v.destareKg ? aNumero(v.destareKg) : undefined,
          cantidadEmpaques: v.cantidadEmpaques ? Number(v.cantidadEmpaques) : 0,
          tipoEmpaqueId: v.tipoEmpaqueId || undefined,
          observacion: v.observacion.trim() || undefined,
        },
      },
      { onSuccess: alTerminar },
    ),
  )

  return (
    <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <p className="mb-4 rounded-md bg-muted px-3 py-2 text-muted-foreground">
          Carga del {fecha(carga.fecha)}
          {carga.placa ? ` · placa ${carga.placa}` : ""} · <strong className="text-foreground">{kg(carga.kg)}</strong>{" "}
          brutos en campo
        </p>
        <FieldGroup className="gap-4">
          <Field data-invalid={!!errors.kgBruto}>
            <FieldLabel htmlFor="rec-kg">Peso bruto en planta (kg)</FieldLabel>
            <Input
              id="rec-kg"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              aria-invalid={!!errors.kgBruto}
              className="text-base font-semibold"
              {...register("kgBruto")}
            />
            {errors.kgBruto ? (
              <FieldError>{errors.kgBruto.message}</FieldError>
            ) : (
              <FieldDescription>Lo que marca la balanza de planta. Obligatorio.</FieldDescription>
            )}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={!!errors.destareKg}>
              <FieldLabel htmlFor="rec-destare">Destare (kg)</FieldLabel>
              <Input id="rec-destare" inputMode="decimal" autoComplete="off" {...register("destareKg")} />
              {errors.destareKg ? <FieldError>{errors.destareKg.message}</FieldError> : null}
            </Field>
            <Field data-invalid={!!errors.cantidadEmpaques}>
              <FieldLabel htmlFor="rec-empaques">Mallas o jabas</FieldLabel>
              <Input id="rec-empaques" inputMode="numeric" autoComplete="off" {...register("cantidadEmpaques")} />
              {errors.cantidadEmpaques ? <FieldError>{errors.cantidadEmpaques.message}</FieldError> : null}
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="rec-tipo-empaque">Tipo de empaque</FieldLabel>
            <NativeSelect id="rec-tipo-empaque" {...register("tipoEmpaqueId")}>
              <NativeSelectOption value="">Sin indicar</NativeSelectOption>
              {(empaques.data?.content ?? []).map((e) => (
                <NativeSelectOption key={e.id} value={e.id}>
                  {e.nombre}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={!!errors.plantaId}>
              <FieldLabel htmlFor="rec-planta">Planta</FieldLabel>
              <NativeSelect id="rec-planta" {...register("plantaId")}>
                {listaPlantas.map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.nombre}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {errors.plantaId ? <FieldError>{errors.plantaId.message}</FieldError> : null}
            </Field>
            <Field data-invalid={!!errors.fechaHora}>
              <FieldLabel htmlFor="rec-fecha">Llegada</FieldLabel>
              <Input id="rec-fecha" type="datetime-local" {...register("fechaHora")} />
              {errors.fechaHora ? <FieldError>{errors.fechaHora.message}</FieldError> : null}
            </Field>
          </div>
          <Field data-invalid={!!errors.observacion}>
            <FieldLabel htmlFor="rec-obs">Observación de llegada (opcional)</FieldLabel>
            <Textarea id="rec-obs" rows={3} {...register("observacion")} />
            <FieldDescription>La inspección de calidad se registra en Cartillas.</FieldDescription>
          </Field>
        </FieldGroup>
        {guardar.isError ? (
          <div className="mt-4">
            <ErrorEstado error={guardar.error} />
          </div>
        ) : null}
      </div>
      <div className="flex justify-end gap-2 border-t px-4 py-3">
        <Button type="button" variant="outline" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardar.isPending || plantas.isPending}>
          {guardar.isPending ? <Spinner /> : null}
          {r ? "Guardar corrección" : "Registrar recepción"}
        </Button>
      </div>
    </form>
  )
}
