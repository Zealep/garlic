import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, datos } from "@/api/cliente"
import type { DefinicionCatalogo } from "./definiciones"

/** Fila de cualquier catálogo de planta tal como la devuelve el API (cada catálogo agrega sus campos). */
export interface FilaCatalogo {
  id: string
  codigo?: string
  nombre?: string
  activo?: boolean
  cultivoId?: string
  orden?: number
  persona?: { tipoDocumento?: string; numeroDocumento?: string; nombres?: string; telefono?: string }
  [campo: string]: unknown
}

interface Pagina {
  content?: FilaCatalogo[]
  totalElements?: number
}

type Respuesta<T> = Promise<{ data?: T; error?: unknown; response: Response }>
interface Init {
  params: { path?: { id: string }; query?: Record<string, unknown> }
  body?: unknown
}

/**
 * Los 9 catálogos comparten la misma forma de API (`/api/v1/planta/<slug>`): se llaman con un cliente sin el tipo
 * de cada ruta (los tipos generados siguen validando el resto de la app). El servidor valida cada campo.
 */
const cliente = api as unknown as {
  GET: (ruta: string, init: Init) => Respuesta<Pagina>
  POST: (ruta: string, init: Init) => Respuesta<FilaCatalogo>
  PUT: (ruta: string, init: Init) => Respuesta<FilaCatalogo>
  PATCH: (ruta: string, init: Init) => Respuesta<FilaCatalogo>
  DELETE: (ruta: string, init: Init) => Respuesta<unknown>
}
const base = (slug: string) => `/api/v1/planta/${slug}`

export function useCatalogo(def: DefinicionCatalogo, q: string) {
  return useQuery({
    queryKey: ["planta", def.slug, { q }],
    queryFn: () =>
      datos(
        cliente.GET(base(def.slug), {
          // Activos e inactivos juntos: los catálogos son cortos y "Mostrar inactivos" filtra en pantalla
          params: {
            query: {
              q: q || undefined,
              page: 0,
              size: 200,
              sort: def.persona ? undefined : ["orden,asc", "nombre,asc"],
            },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

/** Cultivos activos (los catálogos por cultivo se filtran y se crean con uno). */
export function useCultivos() {
  return useQuery({
    queryKey: ["cultivos"],
    queryFn: () => datos(api.GET("/api/v1/catalogos/cultivos")),
    staleTime: Infinity,
  })
}

function useInvalidar(slug: string) {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: ["planta", slug] })
}

export function useGuardarCatalogo(def: DefinicionCatalogo) {
  const invalidar = useInvalidar(def.slug)
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: Record<string, unknown> }) =>
      datos(
        id
          ? cliente.PUT(`${base(def.slug)}/{id}`, { params: { path: { id } }, body })
          : cliente.POST(base(def.slug), { params: {}, body }),
      ),
    onSuccess: invalidar,
  })
}

export function useCambiarEstado(def: DefinicionCatalogo) {
  const invalidar = useInvalidar(def.slug)
  return useMutation({
    mutationFn: ({ id, activar }: { id: string; activar: boolean }) =>
      datos(
        activar
          ? cliente.PATCH(`${base(def.slug)}/{id}/activar`, { params: { path: { id } } })
          : cliente.DELETE(`${base(def.slug)}/{id}`, { params: { path: { id } } }),
      ),
    onSettled: invalidar,
  })
}
