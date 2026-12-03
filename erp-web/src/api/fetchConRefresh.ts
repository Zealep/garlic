/**
 * fetch que agrega el access token y, ante un 401, renueva la sesión una sola vez (aunque fallen varias
 * peticiones a la vez: el refresh token rota y no puede usarse dos veces) y repite la petición.
 */
export interface DependenciasFetch {
  fetch: (req: Request) => Promise<Response>;
  token: () => string | null;
  /** Renueva la sesión; devuelve el access token nuevo o null si ya no hay sesión. */
  refrescar: () => Promise<string | null>;
}

const RUTAS_SIN_REFRESH = "/api/v1/auth/";

function conToken(req: Request, token: string | null): Request {
  if (!token) return req;
  const headers = new Headers(req.headers);
  headers.set("Authorization", `Bearer ${token}`);
  return new Request(req, { headers });
}

export function crearFetchConRefresh(deps: DependenciasFetch) {
  let enCurso: Promise<string | null> | null = null;

  const refrescarUnaVez = () => {
    enCurso ??= deps.refrescar().finally(() => {
      enCurso = null;
    });
    return enCurso;
  };

  return async (req: Request): Promise<Response> => {
    const esAuth = new URL(req.url).pathname.startsWith(RUTAS_SIN_REFRESH);
    const reintento = esAuth ? null : req.clone();
    const tokenUsado = deps.token();
    const respuesta = await deps.fetch(conToken(req, tokenUsado));
    if (respuesta.status !== 401 || !reintento) return respuesta;

    // Otra petición pudo renovar el token mientras esta viajaba.
    const vigente = deps.token();
    const nuevo = vigente && vigente !== tokenUsado ? vigente : await refrescarUnaVez();
    if (!nuevo) return respuesta;
    return deps.fetch(conToken(reintento, nuevo));
  };
}
