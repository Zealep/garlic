import createClient from "openapi-fetch";
import type { paths } from "./schema";
import { crearFetchConRefresh } from "./fetchConRefresh";
import { ErrorApi } from "./errores";
import { sesion } from "./sesion";

const origen = typeof window !== "undefined" ? window.location.origin : "http://localhost";

/** Cliente sin autenticación (login y refresh). */
export const clientePublico = createClient<paths>({ baseUrl: origen });

/** Renueva la sesión con el refresh token. null = la sesión ya no es válida (se vuelve al login). */
export async function refrescarSesion(): Promise<string | null> {
  const refreshToken = sesion.refreshToken();
  if (!refreshToken) {
    sesion.cerrar();
    return null;
  }
  const { data, response } = await clientePublico.POST("/api/v1/auth/refresh", { body: { refreshToken } });
  if (data) {
    sesion.iniciar(data);
    return data.accessToken ?? null;
  }
  // 401: refresh vencido o revocado. Otro estado (5xx) no borra la sesión: puede ser una caída temporal.
  if (response.status === 401) sesion.cerrar();
  return null;
}

export const api = createClient<paths>({
  baseUrl: origen,
  fetch: crearFetchConRefresh({
    fetch: (req) => globalThis.fetch(req),
    token: sesion.accessToken,
    refrescar: refrescarSesion,
  }),
});

/** Devuelve `data` o lanza ErrorApi (para TanStack Query). */
export async function datos<T>(p: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
  const { data, error, response } = await p;
  if (!response.ok) throw new ErrorApi(response.status, error);
  return data as T;
}
