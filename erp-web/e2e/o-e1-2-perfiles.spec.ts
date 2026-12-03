import { expect, test } from "@playwright/test"
import { ADMIN, entrarPorApi, entrarPorPantalla, idDeUsuario, retirarPerfil, usuarioListo } from "./apoyo"

test("O-E1.2 el administrador crea un perfil, le da un permiso y lo asigna; aplica sin volver a entrar", async ({
  page,
  request,
}) => {
  const usuario = await usuarioListo(request)
  const usuarioId = await idDeUsuario(request, usuario)
  // sesión abierta del usuario antes del cambio
  const { accessToken } = await entrarPorApi(request, usuario)
  const yo = async () =>
    (
      (await (
        await request.get("/api/v1/auth/yo", { headers: { Authorization: `Bearer ${accessToken}` } })
      ).json()) as { usuario: { permisos: string[] } }
    ).usuario.permisos

  const nombre = `Consulta E2E ${usuario.dni}`
  let perfilId: string | null = null
  try {
    await entrarPorPantalla(page, ADMIN)
    await page.getByRole("link", { name: "Perfiles y permisos" }).click()
    await expect(page.getByRole("heading", { name: "Perfiles y permisos", level: 1 })).toBeVisible()

    await page.getByLabel("Nombre del perfil nuevo").fill(nombre)
    await page.getByRole("button", { name: "Nuevo perfil" }).click()
    await expect(page.getByRole("columnheader", { name: new RegExp(nombre) })).toBeVisible()

    const precios = page.getByRole("checkbox", { name: new RegExp(`^${nombre}: Ver precios de compra`) })
    await precios.click()
    await expect(precios).toBeChecked()

    await page.getByLabel("Buscar usuarios").fill(usuario.dni)
    const select = page.getByLabel(`E2E ERP ${usuario.dni}`)
    await select.selectOption({ label: nombre })
    await expect(page.getByRole("columnheader", { name: new RegExp(`${nombre}.*1 usuario`) })).toBeVisible()

    // el mismo token del usuario ya trae solo ese permiso
    await expect.poll(yo).toEqual(["compra.precio.ver"])
    perfilId = await select.inputValue()
  } finally {
    if (perfilId) await retirarPerfil(request, perfilId, [usuarioId])
  }
})
