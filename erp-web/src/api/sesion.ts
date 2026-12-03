import type { EmpresaSesion, SesionResponse, UsuarioSesion } from "./tipos"

/**
 * Sesión del ERP: el access token vive solo en memoria; el refresh token (rotativo, 30 días) en localStorage
 * para sobrevivir a recargas, igual que la PWA de compras.
 */
export type EstadoSesion =
  | { estado: "restaurando" }
  | { estado: "anonimo" }
  | { estado: "activa"; accessToken: string; usuario: UsuarioSesion; empresa: EmpresaSesion }

/** Versionada: si cambia el formato de lo guardado, se sube la versión y la sesión vieja se ignora. */
export const CLAVE_REFRESH = "erp:v1:refreshToken"

type Oyente = () => void

function leerRefresh(): string | null {
  try {
    return localStorage.getItem(CLAVE_REFRESH)
  } catch {
    return null
  }
}

function guardarRefresh(valor: string | null) {
  try {
    if (valor) localStorage.setItem(CLAVE_REFRESH, valor)
    else localStorage.removeItem(CLAVE_REFRESH)
  } catch {
    // modo privado o almacenamiento lleno: la sesión dura hasta cerrar la pestaña
  }
}

let actual: EstadoSesion = leerRefresh() ? { estado: "restaurando" } : { estado: "anonimo" }
const oyentes = new Set<Oyente>()

function emitir(nuevo: EstadoSesion) {
  actual = nuevo
  oyentes.forEach((o) => o())
}

export const sesion = {
  obtener: (): EstadoSesion => actual,
  suscribir(oyente: Oyente) {
    oyentes.add(oyente)
    return () => oyentes.delete(oyente)
  },
  accessToken: (): string | null => (actual.estado === "activa" ? actual.accessToken : null),
  refreshToken: leerRefresh,

  /** Guarda lo que devuelven login y refresh. */
  iniciar(r: SesionResponse) {
    if (!r.accessToken || !r.refreshToken || !r.usuario || !r.empresa) {
      throw new Error("Respuesta de sesión incompleta")
    }
    guardarRefresh(r.refreshToken)
    emitir({ estado: "activa", accessToken: r.accessToken, usuario: r.usuario, empresa: r.empresa })
  },

  actualizarUsuario(usuario: UsuarioSesion) {
    if (actual.estado === "activa") emitir({ ...actual, usuario })
  },

  /** No se pudo restaurar (sin conexión): se pide entrar de nuevo sin borrar el refresh token. */
  sinRestaurar() {
    emitir({ estado: "anonimo" })
  },

  cerrar() {
    guardarRefresh(null)
    emitir({ estado: "anonimo" })
  },
}
