import { zodResolver } from "@hookform/resolvers/zod"
import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus"
import { TrashIcon } from "@phosphor-icons/react/dist/csr/Trash"
import {
  useController,
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type UseFormRegister,
} from "react-hook-form"
import { z } from "zod"
import { ErrorEstado } from "@/components/estados"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import type { FilaCatalogo } from "./consultas"
import { useGuardarCatalogo } from "./consultas"
import { TIPOS_DOCUMENTO, type Campo, type DefinicionCatalogo } from "./definiciones"

/** Valores del formulario: los números se editan como texto y se convierten al enviar. */
type Valores = Record<string, unknown> & {
  rangos: { dimension: string; minMm: string; maxMm: string }[]
}

const decimal = (decimales: number) =>
  decimales === 0 ? /^\d+$/ : new RegExp(`^\\d+([.,]\\d{1,${decimales}})?$`)
const aNumero = (s: unknown) => (typeof s === "string" && s.trim() ? Number(s.replace(",", ".")) : undefined)

function esquemaDe(def: DefinicionCatalogo) {
  const forma: Record<string, z.ZodType> = {}
  if (def.persona) {
    forma.tipoDocumento = z.string().min(1, "Elija el tipo de documento")
    forma.numeroDocumento = z
      .string()
      .trim()
      .min(1, "Ingrese el número de documento")
      .max(20, "Máximo 20 caracteres")
    forma.nombres = z.string().trim().min(1, "Ingrese los nombres").max(200, "Máximo 200 caracteres")
    forma.telefono = z.string().trim().max(20, "Máximo 20 caracteres")
  } else {
    forma.codigo = z.string().trim().min(1, "Ingrese el código").max(30, "Máximo 30 caracteres")
    forma.nombre = z.string().trim().min(1, "Ingrese el nombre").max(120, "Máximo 120 caracteres")
    forma.orden = z
      .string()
      .trim()
      .regex(/^\d{0,4}$/, "Número entero")
  }
  for (const c of def.campos) {
    if (c.tipo === "texto") {
      const s = z.string().trim().max(c.max, `Máximo ${c.max} caracteres`)
      forma[c.nombre] = c.requerido ? s.min(1, `Ingrese ${c.etiqueta.toLowerCase()}`) : s
    } else if (c.tipo === "numero") {
      const formato = decimal(c.decimales)
      const mensaje = c.decimales === 0 ? "Número entero" : `Número con hasta ${c.decimales} decimales`
      forma[c.nombre] = z
        .string()
        .trim()
        .refine((v) => (c.requerido ? v.length > 0 : true), `Ingrese ${c.etiqueta.toLowerCase()}`)
        .refine((v) => !v || formato.test(v), mensaje)
        .refine((v) => !v || !c.minimoExclusivo || Number(v.replace(",", ".")) > 0, "Debe ser mayor que 0")
    } else if (c.tipo === "siNo") {
      forma[c.nombre] = z.boolean()
    } else if (c.tipo === "opciones") {
      forma[c.nombre] = z.string().min(1, `Elija ${c.etiqueta.toLowerCase()}`)
    }
  }
  forma.rangos = z.array(
    z
      .object({
        dimension: z.string().trim().max(30, "Máximo 30 caracteres"),
        minMm: z.string().trim().min(1, "Ingrese el mínimo").regex(decimal(1), "Hasta 1 decimal"),
        maxMm: z
          .string()
          .trim()
          .refine((v) => !v || decimal(1).test(v), "Hasta 1 decimal"),
      })
      .refine((r) => !r.maxMm || Number(r.maxMm.replace(",", ".")) > Number(r.minMm.replace(",", ".")), {
        path: ["maxMm"],
        message: "Debe ser mayor que el mínimo",
      }),
  )
  return z.object(forma).superRefine((v, ctx) => {
    if (!def.campos.some((c) => c.tipo === "rangos")) return
    const rangos = v.rangos as unknown[]
    if (v.todos !== true && rangos.length === 0) {
      ctx.addIssue({ code: "custom", path: ["rangos"], message: "Agregue al menos un rango" })
    }
  })
}

function valoresIniciales(def: DefinicionCatalogo, fila: FilaCatalogo | null): Valores {
  const v: Valores = { rangos: [] }
  if (def.persona) {
    v.tipoDocumento = fila?.persona?.tipoDocumento ?? "DNI"
    v.numeroDocumento = fila?.persona?.numeroDocumento ?? ""
    v.nombres = fila?.persona?.nombres ?? ""
    v.telefono = fila?.persona?.telefono ?? ""
    return v
  }
  v.codigo = fila?.codigo ?? ""
  v.nombre = fila?.nombre ?? ""
  v.orden = fila?.orden != null ? String(fila.orden) : ""
  for (const c of def.campos) {
    const actual = fila?.[c.nombre]
    if (c.tipo === "siNo") v[c.nombre] = typeof actual === "boolean" ? actual : c.porDefecto
    else if (c.tipo === "rangos") {
      v.rangos = ((actual as { dimension?: string; minMm?: number; maxMm?: number }[] | undefined) ?? []).map(
        (r) => ({
          dimension: r.dimension ?? "",
          minMm: r.minMm != null ? String(r.minMm) : "",
          maxMm: r.maxMm != null ? String(r.maxMm) : "",
        }),
      )
    } else if (c.tipo === "opciones") v[c.nombre] = typeof actual === "string" ? actual : ""
    else v[c.nombre] = actual != null ? String(actual) : ""
  }
  return v
}

function cuerpoDe(def: DefinicionCatalogo, v: Valores, cultivoId: string | undefined) {
  if (def.persona) {
    return {
      tipoDocumento: v.tipoDocumento,
      numeroDocumento: v.numeroDocumento,
      nombres: v.nombres,
      telefono: (v.telefono as string) || undefined,
    }
  }
  const b: Record<string, unknown> = {
    codigo: v.codigo,
    nombre: v.nombre,
    orden: aNumero(v.orden),
    ...(def.porCultivo ? { cultivoId } : {}),
  }
  for (const c of def.campos) {
    if (c.tipo === "numero") b[c.nombre] = aNumero(v[c.nombre])
    else if (c.tipo === "texto") b[c.nombre] = (v[c.nombre] as string).trim() || undefined
    else if (c.tipo === "rangos") {
      b.rangos =
        v.todos === true
          ? []
          : v.rangos.map((r) => ({
              dimension: r.dimension.trim() || undefined,
              minMm: aNumero(r.minMm),
              maxMm: aNumero(r.maxMm),
            }))
    } else b[c.nombre] = v[c.nombre]
  }
  return b
}

/** Crear o editar un elemento del catálogo (va dentro del panel lateral). */
export function FormularioCatalogo({
  def,
  fila,
  cultivoId,
  alTerminar,
}: {
  def: DefinicionCatalogo
  fila: FilaCatalogo | null
  cultivoId: string | undefined
  alTerminar: () => void
}) {
  const guardar = useGuardarCatalogo(def)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Valores>({
    resolver: zodResolver(esquemaDe(def)) as never,
    defaultValues: valoresIniciales(def, fila),
  })
  const todos = useWatch({ control, name: "todos" })
  const error = (nombre: string) =>
    (errors as Record<string, { message?: string } | undefined>)[nombre]?.message

  const enviar = handleSubmit((v) =>
    guardar.mutate({ id: fila?.id, body: cuerpoDe(def, v, cultivoId) }, { onSuccess: alTerminar }),
  )
  const prefijo = `cat-${def.slug}`

  return (
    <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <FieldGroup className="gap-4">
          {def.persona ? (
            <>
              <Field data-invalid={!!error("tipoDocumento")}>
                <FieldLabel htmlFor={`${prefijo}-tipo`}>Tipo de documento</FieldLabel>
                <NativeSelect id={`${prefijo}-tipo`} {...register("tipoDocumento")}>
                  {TIPOS_DOCUMENTO.map((t) => (
                    <NativeSelectOption key={t.valor} value={t.valor}>
                      {t.texto}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <CampoTexto
                id={`${prefijo}-doc`}
                etiqueta="Número de documento"
                nombre="numeroDocumento"
                register={register}
                error={error("numeroDocumento")}
                autoFocus
                inputMode="text"
              />
              <CampoTexto
                id={`${prefijo}-nombres`}
                etiqueta="Nombres y apellidos"
                nombre="nombres"
                register={register}
                error={error("nombres")}
                autoComplete="off"
              />
              <CampoTexto
                id={`${prefijo}-tel`}
                etiqueta="Teléfono (opcional)"
                nombre="telefono"
                register={register}
                error={error("telefono")}
                type="tel"
              />
            </>
          ) : (
            <>
              <div className="grid grid-cols-[1fr_5rem] gap-3">
                <CampoTexto
                  id={`${prefijo}-codigo`}
                  etiqueta="Código"
                  nombre="codigo"
                  register={register}
                  error={error("codigo")}
                  autoFocus
                  className="uppercase"
                  descripcion="Único; se guarda en mayúsculas."
                />
                <CampoTexto
                  id={`${prefijo}-orden`}
                  etiqueta="Orden"
                  nombre="orden"
                  register={register}
                  error={error("orden")}
                  inputMode="numeric"
                />
              </div>
              <CampoTexto
                id={`${prefijo}-nombre`}
                etiqueta="Nombre"
                nombre="nombre"
                register={register}
                error={error("nombre")}
              />
              {def.campos.map((c) =>
                c.tipo === "rangos" ? (
                  todos === true ? null : (
                    <EditorRangos
                      key={c.nombre}
                      control={control}
                      register={register}
                      errores={errors}
                      prefijo={prefijo}
                    />
                  )
                ) : (
                  <CampoDinamico
                    key={c.nombre}
                    campo={c}
                    prefijo={prefijo}
                    register={register}
                    control={control}
                    error={error(c.nombre)}
                  />
                ),
              )}
            </>
          )}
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
          Guardar
        </Button>
      </div>
    </form>
  )
}

function CampoTexto({
  id,
  etiqueta,
  nombre,
  register,
  error,
  descripcion,
  sufijo,
  ...props
}: {
  id: string
  etiqueta: string
  nombre: string
  register: UseFormRegister<Valores>
  error?: string
  descripcion?: string
  sufijo?: string
} & Omit<React.ComponentProps<typeof Input>, "id" | "name">) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{etiqueta}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input id={id} aria-invalid={!!error} autoComplete="off" {...props} {...register(nombre)} />
        {sufijo ? <span className="text-muted-foreground">{sufijo}</span> : null}
      </div>
      {descripcion && !error ? <FieldDescription>{descripcion}</FieldDescription> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  )
}

function CampoDinamico({
  campo,
  prefijo,
  register,
  control,
  error,
}: {
  campo: Exclude<Campo, { tipo: "rangos" }>
  prefijo: string
  register: UseFormRegister<Valores>
  control: Control<Valores>
  error?: string
}) {
  const id = `${prefijo}-${campo.nombre}`
  if (campo.tipo === "siNo") {
    return <CasillaSiNo id={id} campo={campo} control={control} />
  }
  if (campo.tipo === "opciones") {
    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id}>{campo.etiqueta}</FieldLabel>
        <NativeSelect id={id} aria-invalid={!!error} {...register(campo.nombre)}>
          <NativeSelectOption value="">Elija…</NativeSelectOption>
          {campo.opciones.map((o) => (
            <NativeSelectOption key={o.valor} value={o.valor}>
              {o.texto}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {error ? <FieldError>{error}</FieldError> : null}
      </Field>
    )
  }
  const numero = campo.tipo === "numero"
  return (
    <CampoTexto
      id={id}
      etiqueta={campo.requerido ? campo.etiqueta : `${campo.etiqueta} (opcional)`}
      nombre={campo.nombre}
      register={register}
      error={error}
      descripcion={campo.ayuda}
      sufijo={numero ? campo.sufijo : undefined}
      inputMode={numero ? (campo.decimales === 0 ? "numeric" : "decimal") : undefined}
      maxLength={campo.tipo === "texto" ? campo.max : undefined}
    />
  )
}

function CasillaSiNo({
  id,
  campo,
  control,
}: {
  id: string
  campo: Extract<Campo, { tipo: "siNo" }>
  control: Control<Valores>
}) {
  // Checkbox de Radix no es un input nativo: se enlaza con el estado del formulario
  const { field } = useController({ control, name: campo.nombre })
  return (
    <Field orientation="horizontal">
      <Checkbox id={id} checked={field.value === true} onCheckedChange={(v) => field.onChange(v === true)} />
      <div className="flex flex-col gap-0.5">
        <FieldLabel htmlFor={id} className="font-normal">
          {campo.etiqueta}
        </FieldLabel>
        {campo.ayuda ? <FieldDescription>{campo.ayuda}</FieldDescription> : null}
      </div>
    </Field>
  )
}

function EditorRangos({
  control,
  register,
  errores,
  prefijo,
}: {
  control: Control<Valores>
  register: UseFormRegister<Valores>
  errores: ReturnType<typeof useForm<Valores>>["formState"]["errors"]
  prefijo: string
}) {
  const { fields, append, remove } = useFieldArray({ control, name: "rangos" as never })
  const errorLista = errores.rangos as { message?: string; root?: { message?: string } } | undefined
  const mensajeLista = errorLista?.message ?? errorLista?.root?.message
  return (
    <FieldSet>
      <FieldLegend variant="label">Rangos de diámetro (mm)</FieldLegend>
      <FieldDescription>Uno por dimensión (ej. MEDIO / ENTERO). Sin máximo = “a más”.</FieldDescription>
      <div className="flex flex-col gap-2">
        {fields.map((f, i) => {
          const e = errores.rangos?.[i]
          const msj = e?.dimension?.message ?? e?.minMm?.message ?? e?.maxMm?.message
          return (
            <div key={f.id} className="flex flex-col gap-1">
              <div className="grid grid-cols-[1fr_4.5rem_4.5rem_auto] items-end gap-2">
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${prefijo}-dim-${i}`} className="text-xs text-muted-foreground">
                    Dimensión
                  </Label>
                  <Input
                    id={`${prefijo}-dim-${i}`}
                    autoComplete="off"
                    className="uppercase"
                    {...register(`rangos.${i}.dimension`)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${prefijo}-min-${i}`} className="text-xs text-muted-foreground">
                    Mín.
                  </Label>
                  <Input
                    id={`${prefijo}-min-${i}`}
                    inputMode="decimal"
                    aria-invalid={!!e?.minMm}
                    {...register(`rangos.${i}.minMm`)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${prefijo}-max-${i}`} className="text-xs text-muted-foreground">
                    Máx.
                  </Label>
                  <Input
                    id={`${prefijo}-max-${i}`}
                    inputMode="decimal"
                    aria-invalid={!!e?.maxMm}
                    {...register(`rangos.${i}.maxMm`)}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(i)}
                  aria-label={`Quitar el rango ${i + 1}`}
                >
                  <TrashIcon aria-hidden />
                </Button>
              </div>
              {msj ? <FieldError>{msj}</FieldError> : null}
            </div>
          )
        })}
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => append({ dimension: "", minMm: "", maxMm: "" })}
      >
        <PlusIcon aria-hidden />
        Agregar rango
      </Button>
      {mensajeLista ? <FieldError>{mensajeLista}</FieldError> : null}
    </FieldSet>
  )
}
