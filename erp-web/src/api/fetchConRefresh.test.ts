import { describe, expect, it, vi } from "vitest";
import { crearFetchConRefresh } from "./fetchConRefresh";

const URL_LOTES = "http://localhost/api/v1/lotes";

/** Servidor falso: acepta solo el token "vigente". */
function servidor(vigente: () => string) {
  return vi.fn(async (req: Request) => {
    const ok = req.headers.get("Authorization") === `Bearer ${vigente()}`;
    const cuerpo = req.method === "PUT" ? await req.text() : "";
    return new Response(cuerpo, { status: ok ? 200 : 401 });
  });
}

describe("O-E0.3 fetch con refresco de sesión", () => {
  it("envía el access token", async () => {
    const fetch = servidor(() => "A");
    const f = crearFetchConRefresh({ fetch, token: () => "A", refrescar: vi.fn() });
    expect((await f(new Request(URL_LOTES))).status).toBe(200);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("ante 401 renueva la sesión y repite la petición con su cuerpo", async () => {
    let token = "viejo";
    const fetch = servidor(() => "nuevo");
    const refrescar = vi.fn(async () => (token = "nuevo"));
    const f = crearFetchConRefresh({ fetch, token: () => token, refrescar });

    const r = await f(new Request(URL_LOTES, { method: "PUT", body: '{"a":1}' }));

    expect(r.status).toBe(200);
    expect(await r.text()).toBe('{"a":1}');
    expect(refrescar).toHaveBeenCalledTimes(1);
  });

  it("varias peticiones con 401 a la vez renuevan una sola vez (el refresh token rota)", async () => {
    let token = "viejo";
    const fetch = servidor(() => "nuevo");
    const refrescar = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 10));
      return (token = "nuevo");
    });
    const f = crearFetchConRefresh({ fetch, token: () => token, refrescar });

    const respuestas = await Promise.all([
      f(new Request(URL_LOTES)),
      f(new Request(URL_LOTES)),
      f(new Request(URL_LOTES)),
    ]);

    expect(respuestas.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(refrescar).toHaveBeenCalledTimes(1);
  });

  it("sin sesión renovable devuelve el 401 original", async () => {
    const f = crearFetchConRefresh({
      fetch: servidor(() => "otro"),
      token: () => "viejo",
      refrescar: async () => null,
    });
    expect((await f(new Request(URL_LOTES))).status).toBe(401);
  });

  it("no intenta renovar en las rutas de acceso (login, refresh, logout, clave)", async () => {
    const refrescar = vi.fn();
    const f = crearFetchConRefresh({ fetch: servidor(() => "otro"), token: () => null, refrescar });
    expect((await f(new Request("http://localhost/api/v1/auth/login", { method: "POST" }))).status).toBe(401);
    expect(refrescar).not.toHaveBeenCalled();
  });
});
