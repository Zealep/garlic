import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus"
import { TrashIcon } from "@phosphor-icons/react/dist/csr/Trash"
import { useState } from "react"
import { useFieldArray, useForm } from "react-hook-form"
import { Link } from "react-router"
import { z } from "zod"
import type { CuradoResponse } from "@/api/tipos"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { PERMISO, usePermiso } from "@/features/auth/permisos"
import { fecha, kg } from "@/lib/formato"
import {
  useCerrarCurado,
  useCurados,
  useEliminarCurado,
  useGuardarCurado,
  useLotesPlanta,
  usePlantas,
} from "./consultas"

const numero = /^\d+([.,]\d{1,2})?$/
const aNumero = (s: string) => Number(s.replace(",", "."))
const hoy = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

type Panel = { tipo: "nuevo" } | { tipo: "cerrar"; curado: CuradoResponse } | null

/** Curados abiertos (E3): se abren con los kg de cada lote y se cierran con el peso de salida. */
export function SeccionCurados() {
  const curados = useCurados(true)
  const puedeRegistrar = usePermiso(PERMISO.plantaRecepcion)
  const eliminar = useEliminarCurado()
  const [panel, setPanel] = useState<Panel>(null)

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="py-4">
        <CardTitle>
          <h2 className="font-heading text-base font-bold">Curados abiertos</h2>
        </CardTitle>
        <p className="text-muted-foreground">Se cierran con el peso de salida: la diferencia es la pérdida por secado.</p>
        {puedeRegistrar ? (
          <CardAction>
            <Button onClick={() => setPanel({ tipo: "nuevo" })}>
              <PlusIcon aria-hidden />
              Nuevo curado
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      {curados.isPending ? (
        <div className="px-4">
          <Cargando />
        </div>
      ) : curados.isError ? (
        <div className="p-4">
          <ErrorEstado error={curados.error} reintentar={() => void curados.refetch()} />
        </div>
      ) : curados.data.length === 0 ? (
        <Vacio texto="No hay curados abiertos." />
      ) : (
        <ul className="divide-y border-t">
          {curados.data.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-48 flex-1">
                <p className="font-medium">
                  Desde el {fecha(c.fechaInicio)} · {c.planta} · <span className="cifra">{kg(c.kgEntrada)}</span>
                </p>
                <p className="text-muted-foreground">
                  {(c.lotes ?? []).map((l, i) => (
                    <span key={l.loteId}>
                      {i > 0 ? ", " : ""}
                      <Link to={`/planta/lotes/${l.loteId}`} className="hover:underline">
                        {l.codigo}
                      </Link>{" "}
                      <span className="cifra">({kg(l.kgEntrada)})</span>
                    </span>
                  ))}
                </p>
              </div>
              {puedeRegistrar ? (
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={eliminar.isPending}
                    onClick={() => eliminar.mutate(c.id ?? "")}
                    aria-label={`Eliminar el curado del ${fecha(c.fechaInicio)}`}
                  >
                    Eliminar
                  </Button>
                  <Button size="sm" onClick={() => setPanel({ tipo: "cerrar", curado: c })}>
                    Cerrar curado
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {eliminar.isError ? (
        <div className="p-4">
          <ErrorEstado error={eliminar.error} />
        </div>
      ) : null}

      <Sheet open={panel !== null} onOpenChange={(abierto) => (abierto ? null : setPanel(null))}>
        <SheetContent className="w-full gap-0 sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="font-heading text-base font-bold">
              {panel?.tipo === "cerrar" ? "Cerrar curado" : "Nuevo curado"}
            </SheetTitle>
            <SheetDescription>
              {panel?.tipo === "cerrar"
                ? `Entraron ${kg(panel.curado.kgEntrada)} el ${fecha(panel.curado.fechaInicio)}.`
                : "Lotes recibidos que entran a curado o secado, con sus kg."}
            </SheetDescription>
          </SheetHeader>
          {panel?.tipo === "nuevo" ? <FormularioCurado alTerminar={() => setPanel(null)} /> : null}
          {panel?.tipo === "cerrar" ? (
            <FormularioCierre curado={panel.curado} alTerminar={() => setPanel(null)} />
          ) : null}
        </SheetContent>
      </Sheet>
    </Card>
  )
}

const esquemaCurado = z.object({
  plantaId: z.string().min(1, "Elija la planta"),
  fechaInicio: z.string().min(1, "Indique la fecha"),
  lotes: z
    .array(
      z.object({
        loteId: z.string().min(1, "Elija el lote"),
        kgEntrada: z
          .string()
          .trim()
          .regex(numero, "Número con hasta 2 decimales")
          .refine((v) => aNumero(v) > 0, "Debe ser mayor que 0"),
      }),
    )
    .min(1, "Agregue al menos un lote"),
})
type ValoresCurado = z.infer<typeof esquemaCurado>

function FormularioCurado({ alTerminar }: { alTerminar: () => void }) {
  const plantas = usePlantas()
  // Lotes con kg recibidos sin curar (el servidor vuelve a validar)
  const lotes = useLotesPlanta(undefined, "")
  const disponibles = (lotes.data ?? []).filter((l) => (l.kgPorCurar ?? 0) > 0)
  const porCurar = new Map(disponibles.map((l) => [l.loteId, l.kgPorCurar ?? 0]))
  const guardar = useGuardarCurado()
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ValoresCurado>({
    resolver: zodResolver(esquemaCurado),
    values: { plantaId: plantas.data?.content?.[0]?.id ?? "", fechaInicio: hoy(), lotes: [{ loteId: "", kgEntrada: "" }] },
    resetOptions: { keepDirtyValues: true },
  })
  const { fields, append, remove } = useFieldArray({ control, name: "lotes" })

  const enviar = handleSubmit((v) =>
    guardar.mutate(
      {
        id: crypto.randomUUID(),
        body: {
          plantaId: v.plantaId,
          fechaInicio: v.fechaInicio,
          lotes: v.lotes.map((l) => ({ loteId: l.loteId, kgEntrada: aNumero(l.kgEntrada) })),
        },
      },
      { onSuccess: alTerminar },
    ),
  )

  return (
    <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <FieldGroup className="gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field data-invalid={!!errors.plantaId}>
              <FieldLabel htmlFor="cur-planta">Planta</FieldLabel>
              <NativeSelect id="cur-planta" {...register("plantaId")}>
                {(plantas.data?.content ?? []).map((p) => (
                  <NativeSelectOption key={p.id} value={p.id}>
                    {p.nombre}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field data-invalid={!!errors.fechaInicio}>
              <FieldLabel htmlFor="cur-fecha">Inicio</FieldLabel>
              <Input id="cur-fecha" type="date" {...register("fechaInicio")} />
              {errors.fechaInicio ? <FieldError>{errors.fechaInicio.message}</FieldError> : null}
            </Field>
          </div>
          <FieldSet>
            <FieldLegend variant="label">Lotes</FieldLegend>
            {lotes.isPending ? (
              <Cargando />
            ) : disponibles.length === 0 ? (
              <FieldDescription>No hay lotes recibidos pendientes de curar.</FieldDescription>
            ) : (
              <FieldDescription>Se sugiere todo lo recibido sin curar; puede ser menos.</FieldDescription>
            )}
            {fields.map((f, i) => {
              const e = errors.lotes?.[i]
              return (
                <div key={f.id} className="flex flex-col gap-1">
                  <div className="grid grid-cols-[1fr_7rem_auto] items-end gap-2">
                    <div className="flex flex-col gap-1">
                      <Label htmlFor={`cur-lote-${i}`} className="text-xs text-muted-foreground">
                        Lote
                      </Label>
                      <NativeSelect
                        id={`cur-lote-${i}`}
                        aria-invalid={!!e?.loteId}
                        {...register(`lotes.${i}.loteId`, {
                          onChange: (ev: { target: { value: string } }) => {
                            const kgSugerido = porCurar.get(ev.target.value)
                            if (kgSugerido) setValue(`lotes.${i}.kgEntrada`, String(kgSugerido), { shouldDirty: true })
                          },
                        })}
                      >
                        <NativeSelectOption value="">Elija…</NativeSelectOption>
                        {disponibles.map((l) => (
                          <NativeSelectOption key={l.loteId} value={l.loteId}>
                            {l.codigo} · {l.agricultor} ({kg(l.kgPorCurar)})
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Label htmlFor={`cur-kg-${i}`} className="text-xs text-muted-foreground">
                        Kg que entran
                      </Label>
                      <Input
                        id={`cur-kg-${i}`}
                        inputMode="decimal"
                        autoComplete="off"
                        aria-invalid={!!e?.kgEntrada}
                        {...register(`lotes.${i}.kgEntrada`)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(i)}
                      disabled={fields.length === 1}
                      aria-label={`Quitar el lote ${i + 1}`}
                    >
                      <TrashIcon aria-hidden />
                    </Button>
                  </div>
                  {e?.loteId?.message || e?.kgEntrada?.message ? (
                    <FieldError>{e.loteId?.message ?? e.kgEntrada?.message}</FieldError>
                  ) : null}
                </div>
              )
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => append({ loteId: "", kgEntrada: "" })}
            >
              <PlusIcon aria-hidden />
              Agregar lote
            </Button>
          </FieldSet>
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
        <Button type="submit" disabled={guardar.isPending}>
          {guardar.isPending ? <Spinner /> : null}
          Abrir curado
        </Button>
      </div>
    </form>
  )
}

const esquemaCierre = z.object({
  fechaFin: z.string().min(1, "Indique la fecha"),
  kgSalida: z.string().trim().min(1, "Indique el peso de salida").regex(numero, "Número con hasta 2 decimales"),
})
type ValoresCierre = z.infer<typeof esquemaCierre>

function FormularioCierre({ curado, alTerminar }: { curado: CuradoResponse; alTerminar: () => void }) {
  const cerrar = useCerrarCurado()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ValoresCierre>({
    resolver: zodResolver(esquemaCierre),
    defaultValues: { fechaFin: hoy(), kgSalida: "" },
  })
  const enviar = handleSubmit((v) =>
    cerrar.mutate(
      { id: curado.id ?? "", fechaFin: v.fechaFin, kgSalida: aNumero(v.kgSalida) },
      { onSuccess: alTerminar },
    ),
  )
  return (
    <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <FieldGroup className="gap-4">
          <Field data-invalid={!!errors.kgSalida}>
            <FieldLabel htmlFor="cie-kg">Peso de salida (kg)</FieldLabel>
            <Input
              id="cie-kg"
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              className="text-base font-semibold"
              aria-invalid={!!errors.kgSalida}
              {...register("kgSalida")}
            />
            {errors.kgSalida ? (
              <FieldError>{errors.kgSalida.message}</FieldError>
            ) : (
              <FieldDescription>
                Se reparte entre los lotes según lo que entró de cada uno. Cerrado, ya no se edita.
              </FieldDescription>
            )}
          </Field>
          <Field data-invalid={!!errors.fechaFin}>
            <FieldLabel htmlFor="cie-fecha">Fecha de cierre</FieldLabel>
            <Input id="cie-fecha" type="date" {...register("fechaFin")} />
            {errors.fechaFin ? <FieldError>{errors.fechaFin.message}</FieldError> : null}
          </Field>
        </FieldGroup>
        {cerrar.isError ? (
          <div className="mt-4">
            <ErrorEstado error={cerrar.error} />
          </div>
        ) : null}
      </div>
      <div className="flex justify-end gap-2 border-t px-4 py-3">
        <Button type="button" variant="outline" onClick={alTerminar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={cerrar.isPending}>
          {cerrar.isPending ? <Spinner /> : null}
          Cerrar curado
        </Button>
      </div>
    </form>
  )
}
