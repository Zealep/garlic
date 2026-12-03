import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, datos } from "@/api/cliente"
import { ErrorApi } from "@/api/errores"
import type { CuradoRequest, ParametroPlantaRequest, RecepcionRequest } from "@/api/tipos"

export type EstadoPlanta = "POR_RECIBIR" | "RECIBIDO_PARCIAL" | "RECIBIDO" | "EN_CURADO"

export const ESTADOS_PLANTA: { valor: EstadoPlanta; texto: string }[] = [
  { valor: "POR_RECIBIR", texto: "Por recibir" },
  { valor: "RECIBIDO_PARCIAL", texto: "Recibido parcial" },
  { valor: "EN_CURADO", texto: "En curado" },
  { valor: "RECIBIDO", texto: "Recibido" },
]

export function useLotesPlanta(estado: EstadoPlanta | undefined, q: string) {
  return useQuery({
    queryKey: ["planta", "lotes", { estado, q }],
    queryFn: () =>
      datos(api.GET("/api/v1/planta/lotes", { params: { query: { estado, q: q || undefined } } })),
    placeholderData: keepPreviousData,
  })
}

export function useLotePlanta(loteId: string) {
  return useQuery({
    queryKey: ["planta", "lotes", loteId],
    queryFn: () => datos(api.GET("/api/v1/planta/lotes/{loteId}", { params: { path: { loteId } } })),
  })
}

/** Plantas activas (para elegir dónde se recibe o se cura). */
export function usePlantas() {
  return useQuery({
    queryKey: ["planta", "plantas", "activas"],
    queryFn: () =>
      datos(
        api.GET("/api/v1/planta/plantas", {
          params: { query: { activo: true, page: 0, size: 100, sort: ["orden,asc", "nombre,asc"] } },
        }),
      ),
    staleTime: 5 * 60_000,
  })
}

/** Empaques de campo (mallas, jabas, sacos): los mismos de la compra. */
export function useEmpaquesCampo() {
  return useQuery({
    queryKey: ["catalogos", "tipos-empaque", "activos"],
    queryFn: () =>
      datos(
        api.GET("/api/v1/catalogos/tipos-empaque", {
          params: { query: { activo: true, page: 0, size: 100, sort: ["orden,asc", "nombre,asc"] } },
        }),
      ),
    staleTime: 5 * 60_000,
  })
}

export function useCurados(abiertos?: boolean) {
  return useQuery({
    queryKey: ["planta", "curados", { abiertos }],
    queryFn: () => datos(api.GET("/api/v1/planta/curados", { params: { query: { abiertos } } })),
  })
}

export function useParametrosPlanta() {
  return useQuery({
    queryKey: ["planta", "parametros"],
    queryFn: () => datos(api.GET("/api/v1/planta/parametros")),
  })
}

/** Todo lo de planta cambia junto (estado del lote, stock, curados): se invalida en bloque. */
function useInvalidarPlanta() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ["planta"] })
}

export function useGuardarRecepcion() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: RecepcionRequest }) =>
      datos(api.PUT("/api/v1/planta/recepciones/{id}", { params: { path: { id } }, body })),
    onSuccess: invalidar,
  })
}

export function useAnularRecepcion() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: (id: string) =>
      datos(api.DELETE("/api/v1/planta/recepciones/{id}", { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useSubirFoto() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: ({ id, archivo }: { id: string; archivo: File }) =>
      datos(
        api.POST("/api/v1/planta/recepciones/{id}/foto", {
          params: { path: { id } },
          body: { archivo: archivo as unknown as string },
          bodySerializer: () => {
            const fd = new FormData()
            fd.append("archivo", archivo)
            return fd
          },
        }),
      ),
    onSuccess: invalidar,
  })
}

/** La foto pide el token: se baja como blob y se abre en otra pestaña. */
export async function abrirFoto(id: string) {
  const ventana = window.open("", "_blank")
  const { data, response } = await api.GET("/api/v1/planta/recepciones/{id}/foto", {
    params: { path: { id } },
    parseAs: "blob",
  })
  if (!response.ok || !data) {
    ventana?.close()
    throw new ErrorApi(response.status, undefined)
  }
  const url = URL.createObjectURL(data)
  if (ventana) ventana.location.href = url
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export function useGuardarCurado() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: CuradoRequest }) =>
      datos(api.PUT("/api/v1/planta/curados/{id}", { params: { path: { id } }, body })),
    onSuccess: invalidar,
  })
}

export function useCerrarCurado() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: ({ id, fechaFin, kgSalida }: { id: string; fechaFin: string; kgSalida: number }) =>
      datos(
        api.POST("/api/v1/planta/curados/{id}/cierre", {
          params: { path: { id } },
          body: { fechaFin, kgSalida },
        }),
      ),
    onSuccess: invalidar,
  })
}

export function useEliminarCurado() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: (id: string) => datos(api.DELETE("/api/v1/planta/curados/{id}", { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useGuardarParametros() {
  const invalidar = useInvalidarPlanta()
  return useMutation({
    mutationFn: ({ cultivoId, body }: { cultivoId: string; body: ParametroPlantaRequest }) =>
      datos(api.PUT("/api/v1/planta/parametros/{cultivoId}", { params: { path: { cultivoId } }, body })),
    onSuccess: invalidar,
  })
}
