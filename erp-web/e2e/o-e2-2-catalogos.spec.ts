import { expect, test, type APIRequestContext, type Page } from "@playwright/test"
import { ADMIN, entrarPorApi, entrarPorPantalla } from "./apoyo"

/** Entra y abre un catálogo por el menú (recargar la página perdería el token, que vive en memoria). */
async function abrirCatalogo(page: Page, titulo: string) {
  await entrarPorPantalla(page, ADMIN)
  await page.getByRole("link", { name: "Catálogos de planta" }).click()
  await page.getByRole("navigation", { name: "Catálogos de planta" }).getByRole("link", { name: titulo }).click()
}

/** Deja inactivo lo que creó la prueba (los catálogos no se borran; inactivos no se muestran por defecto). */
async function desactivar(request: APIRequestContext, recurso: string, codigo: string) {
  const { accessToken } = await entrarPorApi(request, ADMIN)
  const headers = { Authorization: `Bearer ${accessToken}` }
  const pagina = (await (await request.get(`/api/v1/planta/${recurso}?q=${codigo}`, { headers })).json()) as {
    content: { id: string; activo: boolean }[]
  }
  for (const f of pagina.content.filter((x) => x.activo)) {
    await request.delete(`/api/v1/planta/${recurso}/${f.id}`, { headers })
  }
}

test("O-E2.2 una presentación nueva aparece al instante; se edita, se desactiva y se reactiva", async ({
  page,
  request,
}) => {
  const codigo = `MALLITA_E2E_${Date.now().toString(36).toUpperCase()}`
  try {
    await abrirCatalogo(page, "Presentaciones")
    await expect(page.getByRole("heading", { name: "Catálogos de planta", level: 1 })).toBeVisible()
    const nav = page.getByRole("navigation", { name: "Catálogos de planta" })
    await expect(nav.getByRole("link", { name: "Presentaciones" })).toHaveAttribute("aria-current", "page")
    // la semilla del cliente ya está
    await expect(page.getByRole("rowheader", { name: "MALLITA_3", exact: true })).toBeVisible()

    await page.getByRole("button", { name: "Nueva presentación" }).click()
    const panel = page.getByRole("dialog", { name: "Nueva presentación" })
    await panel.getByRole("button", { name: "Guardar" }).click()
    await expect(panel.getByText("Ingrese el código")).toBeVisible()
    await panel.getByLabel("Código").fill(codigo)
    await panel.getByLabel("Nombre").fill("Mallita 6 bulbos")
    await panel.getByLabel("Bulbos por unidad (opcional)").fill("6")
    await panel.getByRole("button", { name: "Guardar" }).click()
    await expect(panel).toBeHidden()

    const fila = page.getByRole("row", { name: new RegExp(codigo) })
    await expect(fila).toContainText("Mallita 6 bulbos")
    await expect(fila).toContainText("6")

    await fila.getByRole("button", { name: /^Editar/ }).click()
    const editar = page.getByRole("dialog", { name: "Editar presentación" })
    await editar.getByLabel("Nombre").fill("Mallita tubular 6 bulbos")
    await editar.getByRole("button", { name: "Guardar" }).click()
    await expect(fila).toContainText("Mallita tubular 6 bulbos")

    await fila.getByRole("button", { name: /^Desactivar/ }).click()
    await expect(fila).toBeHidden()
    await page.getByLabel(/Mostrar inactivos/).click()
    await expect(fila).toContainText("Inactivo")
    await fila.getByRole("button", { name: /^Activar/ }).click()
    await expect(fila).not.toContainText("Inactivo")
  } finally {
    await desactivar(request, "presentaciones", codigo)
  }
})

test("O-E2.2 un calibre nuevo con sus rangos en mm (la semilla trae C5 a C7 y CB)", async ({ page, request }) => {
  const codigo = `C8_E2E_${Date.now().toString(36).toUpperCase()}`
  try {
    await abrirCatalogo(page, "Calibres")
    await expect(page.getByRole("row", { name: /^C6\b/ })).toContainText("MEDIO 55–65 mm · ENTERO 60–69 mm")
    await expect(page.getByRole("row", { name: /^CB\b/ })).toContainText("Todos los calibres")

    await page.getByRole("button", { name: "Nuevo calibre" }).click()
    const panel = page.getByRole("dialog", { name: "Nuevo calibre" })
    await panel.getByLabel("Código").fill(codigo)
    await panel.getByLabel("Nombre").fill("C8")
    await panel.getByRole("button", { name: "Guardar" }).click()
    await expect(panel.getByText("Agregue al menos un rango")).toBeVisible()

    await panel.getByRole("button", { name: "Agregar rango" }).click()
    await panel.getByLabel("Dimensión").fill("entero")
    await panel.getByLabel("Mín.").fill("80")
    await panel.getByLabel("Máx.").fill("75")
    await panel.getByRole("button", { name: "Guardar" }).click()
    await expect(panel.getByText("Debe ser mayor que el mínimo")).toBeVisible()
    await panel.getByLabel("Máx.").fill("")
    await panel.getByRole("button", { name: "Guardar" }).click()
    await expect(panel).toBeHidden()
    await expect(page.getByRole("row", { name: new RegExp(codigo) })).toContainText("ENTERO 80 a más mm")
  } finally {
    await desactivar(request, "calibres", codigo)
  }
})
