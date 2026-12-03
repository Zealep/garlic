import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, datos } from "@/api/cliente"
import type { PerfilAccesoResponse } from "@/api/tipos"

export function usePermisosCatalogo() {
  return useQuery({
    queryKey: ["permisos"],
    queryFn: () => datos(api.GET("/api/v1/permisos")),
    staleTime: Infinity,
  })
}

export function usePerfiles() {
  return useQuery({ queryKey: ["perfiles"], queryFn: () => datos(api.GET("/api/v1/perfiles")) })
}

export function useAsignaciones() {
  return useQuery({
    queryKey: ["perfiles", "asignaciones"],
    queryFn: () => datos(api.GET("/api/v1/perfiles/asignaciones")),
  })
}

export function useUsuarios(q: string) {
  return useQuery({
    queryKey: ["usuarios", { q }],
    queryFn: () =>
      datos(
        api.GET("/api/v1/usuarios", {
          params: { query: { q: q || undefined, activo: true, page: 0, size: 50, sort: ["nombres,asc"] } },
        }),
      ),
    placeholderData: keepPreviousData,
  })
}

export interface DatosPerfil {
  id: string
  nombre: string
  descripcion?: string
  activo: boolean
  permisos: string[]
}

/** Los cambios de perfiles afectan los permisos de la sesión actual: también se refresca "yo". */
function useInvalidarPerfiles() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["perfiles"] }),
      qc.invalidateQueries({ queryKey: ["auth", "yo"] }),
    ])
}

export function useGuardarPerfil() {
  const invalidar = useInvalidarPerfiles()
  return useMutation({
    mutationFn: ({ id, ...body }: DatosPerfil) =>
      datos(api.PUT("/api/v1/perfiles/{id}", { params: { path: { id } }, body })),
    onSettled: invalidar,
  })
}

export function useAsignarPerfil() {
  const invalidar = useInvalidarPerfiles()
  return useMutation({
    mutationFn: ({ usuarioId, perfilId }: { usuarioId: string; perfilId: string | null }) =>
      datos(
        api.PUT("/api/v1/usuarios/{id}/perfil", {
          params: { path: { id: usuarioId } },
          // null = sin perfil (acceso completo)
          body: { perfilId: perfilId ?? undefined },
        }),
      ),
    onSettled: invalidar,
  })
}

export const datosDe = (p: PerfilAccesoResponse): DatosPerfil => ({
  id: p.id ?? "",
  nombre: p.nombre ?? "",
  descripcion: p.descripcion ?? undefined,
  activo: p.activo ?? true,
  permisos: p.permisos ?? [],
})
