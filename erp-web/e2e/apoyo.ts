import { expect, type APIRequestContext, type Page } from "@playwright/test"
import { randomUUID } from "node:crypto"

/**
 * Datos de prueba creados por API contra el backend local (perfil dev). El administrador E2E viene del seed dev
 * (R__seed_demo.sql) y solo crea los usuarios de cada prueba.
 */
export const ADMIN = {
  dni: process.env.ERP_E2E_ADMIN_DNI ?? "40000099",
  clave: process.env.ERP_E2E_ADMIN_CLAVE ?? "E2eAdmin2026",
}

export interface Credencial {
  dni: string
  clave: string
}

async function ok<T>(respuesta: Awaited<ReturnType<APIRequestContext["get"]>>): Promise<T> {
  expect(respuesta.ok(), `${respuesta.url()} → ${respuesta.status()} ${await respuesta.text()}`).toBeTruthy()
  return (await respuesta.json()) as T
}

export async function entrarPorApi(request: APIRequestContext, c: Credencial) {
  return ok<{ accessToken: string; refreshToken: string }>(
    await request.post("/api/v1/auth/login", { data: { ...c, dispositivo: "e2e" } }),
  )
}

const dniAlAzar = () => String(Math.floor(10_000_000 + Math.random() * 89_999_999))

/** Usuario nuevo con clave temporal (como lo crea el administrador). */
export async function usuarioTemporal(request: APIRequestContext): Promise<Credencial> {
  const { accessToken } = await entrarPorApi(request, ADMIN)
  const nuevo = { dni: dniAlAzar(), clave: "Temporal2026" }
  await ok(
    await request.post("/api/v1/usuarios", {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { nombres: `E2E ERP ${nuevo.dni}`, dni: nuevo.dni, rol: "EVALUADOR", clave: nuevo.clave },
    }),
  )
  return nuevo
}

/** Usuario listo para trabajar (ya cambió su clave temporal). */
export async function usuarioListo(request: APIRequestContext): Promise<Credencial> {
  const temporal = await usuarioTemporal(request)
  const { accessToken } = await entrarPorApi(request, temporal)
  const definitiva = "Definitiva2026"
  await ok(
    await request.put("/api/v1/auth/clave", {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: { actual: temporal.clave, nueva: definitiva },
    }),
  )
  return { dni: temporal.dni, clave: definitiva }
}

async function primero(request: APIRequestContext, token: string, ruta: string): Promise<string> {
  const pagina = await ok<{ content: { id: string }[] }>(
    await request.get(ruta, {
      headers: { Authorization: `Bearer ${token}` },
      params: { activo: true, size: 1 },
    }),
  )
  const id = pagina.content[0]?.id
  expect(id, `sin datos en ${ruta} (¿backend sin el seed dev?)`).toBeTruthy()
  return id!
}

/** Lote nuevo con 2 cargas, un gasto vinculado y un pago, registrado por API como lo haría la app. */
export async function loteConCompra(request: APIRequestContext, c: Credencial) {
  const { accessToken } = await entrarPorApi(request, c)
  const auth = { Authorization: `Bearer ${accessToken}` }
  const [campaniaId, variedadId, agricultorId, tipoCompraId, condicionPagoId, tipoGastoId] =
    await Promise.all(
      [
        "/api/v1/catalogos/campanias",
        "/api/v1/catalogos/variedades",
        "/api/v1/agricultores",
        "/api/v1/catalogos/tipos-compra",
        "/api/v1/catalogos/condiciones-pago",
        "/api/v1/catalogos/tipos-gasto",
      ].map((r) => primero(request, accessToken, r)),
    )
  const loteId = randomUUID()
  await ok(
    await request.post("/api/v1/lotes", {
      headers: auth,
      data: {
        id: loteId,
        campaniaId,
        variedadId,
        agricultorId,
        tipoCompraId,
        zona: `E2E ${loteId.slice(0, 8)}`,
        // con punto GPS la ciudad / CCPP es opcional
        latitud: -16.3575,
        longitud: -72.2019,
      },
    }),
  )
  const hoy = new Date().toISOString().slice(0, 10)
  for (const [kg, destareKg] of [
    [15000, 150],
    [15000, 150],
  ]) {
    await ok(
      await request.put(`/api/v1/lotes/${loteId}/cargas/${randomUUID()}`, {
        headers: auth,
        data: { fecha: hoy, placa: "E2E-123", kg, cantidadEmpaques: 375, precioKg: 2.8, destareKg },
      }),
    )
  }
  await ok(
    await request.put(`/api/v1/lotes/${loteId}/gastos/${randomUUID()}`, {
      headers: auth,
      data: { tipoGastoId, fecha: hoy, monto: 2800, descripcion: "Flete E2E" },
    }),
  )
  await ok(
    await request.put(`/api/v1/lotes/${loteId}/pagos/${randomUUID()}`, {
      headers: auth,
      data: { fecha: hoy, condicionPagoId, monto: 50000, referencia: "E2E" },
    }),
  )
  return { loteId, accessToken }
}

export async function entrarPorPantalla(page: Page, c: Credencial) {
  await page.goto("/login")
  await page.getByLabel("DNI").fill(c.dni)
  await page.getByLabel("Contraseña", { exact: true }).fill(c.clave)
  await page.getByRole("button", { name: "Entrar" }).click()
}

// ---------------------------------------------------------------- E1: perfiles

async function tokenAdmin(request: APIRequestContext) {
  return (await entrarPorApi(request, ADMIN)).accessToken
}

export async function idDeUsuario(request: APIRequestContext, c: Credencial): Promise<string> {
  const r = await ok<{ usuario: { id: string } }>(
    await request.post("/api/v1/auth/login", { data: { ...c, dispositivo: "e2e" } }),
  )
  return r.usuario.id
}

/** Perfil nuevo (nombre único por corrida) con los permisos indicados. */
export async function crearPerfil(request: APIRequestContext, nombre: string, permisos: string[]) {
  const id = randomUUID()
  await ok(
    await request.put(`/api/v1/perfiles/${id}`, {
      headers: { Authorization: `Bearer ${await tokenAdmin(request)}` },
      data: { nombre, permisos, activo: true },
    }),
  )
  return id
}

export async function asignarPerfil(request: APIRequestContext, usuarioId: string, perfilId: string | null) {
  await ok(
    await request.put(`/api/v1/usuarios/${usuarioId}/perfil`, {
      headers: { Authorization: `Bearer ${await tokenAdmin(request)}` },
      data: { perfilId },
    }),
  )
}

/** Limpieza: quita el perfil a sus usuarios y lo desactiva (los perfiles no se borran). */
export async function retirarPerfil(request: APIRequestContext, perfilId: string, usuarioIds: string[]) {
  const auth = { Authorization: `Bearer ${await tokenAdmin(request)}` }
  for (const u of usuarioIds) await asignarPerfil(request, u, null)
  const perfiles = await ok<{ id: string; nombre: string; permisos: string[] }[]>(
    await request.get("/api/v1/perfiles", { headers: auth }),
  )
  const p = perfiles.find((x) => x.id === perfilId)
  if (p) {
    await ok(
      await request.put(`/api/v1/perfiles/${perfilId}`, {
        headers: auth,
        data: { nombre: p.nombre, permisos: p.permisos, activo: false },
      }),
    )
  }
}

export async function anularLote(request: APIRequestContext, loteId: string) {
  await request.post(`/api/v1/lotes/${loteId}/anular`, {
    headers: { Authorization: `Bearer ${await tokenAdmin(request)}` },
  })
}
