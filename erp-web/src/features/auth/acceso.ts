import { useQuery } from "@tanstack/react-query"
import { useSyncExternalStore } from "react"
import { api, clientePublico, datos, refrescarSesion } from "@/api/cliente"
import { ErrorApi } from "@/api/errores"
import { sesion } from "@/api/sesion"

export function useSesion() {
  return useSyncExternalStore(sesion.suscribir, sesion.obtener)
}

export async function entrar(dni: string, clave: string) {
  const { data, error, response } = await clientePublico.POST("/api/v1/auth/login", {
    body: { dni, clave, dispositivo: "erp-web" },
  })
  if (!data) throw new ErrorApi(response.status, error)
  sesion.iniciar(data)
  return data
}

/** Al abrir la web con un refresh token guardado. */
export async function restaurarSesion() {
  try {
    const token = await refrescarSesion()
    if (!token && sesion.obtener().estado === "restaurando") sesion.sinRestaurar()
  } catch {
    sesion.sinRestaurar()
  }
}

export async function salir() {
  const refreshToken = sesion.refreshToken()
  try {
    if (refreshToken) await clientePublico.POST("/api/v1/auth/logout", { body: { refreshToken } })
  } finally {
    sesion.cerrar()
  }
}

export async function cambiarClave(actual: string, nueva: string) {
  const perfil = await datos(api.PUT("/api/v1/auth/clave", { body: { actual, nueva } }))
  if (perfil.usuario) sesion.actualizarUsuario(perfil.usuario)
  return perfil
}

/**
 * Mantiene al día los datos del usuario (permisos y perfil, E1): un cambio de perfil aplica sin volver a entrar.
 * Se vuelve a pedir al volver a la pestaña y cada 5 minutos.
 */
export function useRefrescoDeSesion() {
  useQuery({
    queryKey: ["auth", "yo"],
    queryFn: async () => {
      const yo = await datos(api.GET("/api/v1/auth/yo"))
      if (yo.usuario) sesion.actualizarUsuario(yo.usuario)
      return yo
    },
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  })
}
