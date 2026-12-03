import { expect, test } from "@playwright/test"
import { randomUUID } from "node:crypto"
import { ADMIN, anularLote, entrarPorPantalla, loteConCompra } from "./apoyo"

test("O-E3.1 / O-E3.2 recibir una carga: el peso es obligatorio, la diferencia se calcula y el lote queda parcial", async ({
  page,
  request,
}) => {
  // Lote con 2 cargas de 15 000 kg (destare 150) registradas por API como la app de compras
  const { loteId } = await loteConCompra(request, ADMIN)
  const zona = `E2E ${loteId.slice(0, 8)}`
  try {
    await entrarPorPantalla(page, ADMIN)
    await page.getByRole("link", { name: "Recepción en planta" }).click()
    await expect(page.getByRole("heading", { name: "Recepción en planta", level: 1 })).toBeVisible()
    await page.getByLabel("Buscar").fill(zona)
    const tabla = page.getByRole("region", { name: "Lotes de campo en planta" })
    await expect(tabla.getByRole("row")).toHaveCount(2) // encabezado + el lote
    await expect(tabla.getByText(zona)).toBeVisible()
    await expect(tabla.getByText("Por recibir")).toBeVisible()
    await tabla.getByRole("link").click()

    await expect(page.getByText("0 de 2")).toBeVisible()
    await page.getByRole("button", { name: "Recibir", exact: true }).first().click()
    const panel = page.getByRole("dialog", { name: "Recibir carga" })

    // O-E3.2: sin peso no se registra
    await panel.getByRole("button", { name: "Registrar recepción" }).click()
    await expect(panel.getByText("Indique el peso de ingreso")).toBeVisible()

    // O-E3.1: 14 700 frente a 15 000 de campo = −300 kg (−2,00 %), dentro de la tolerancia de 2 %
    await expect(panel.getByLabel("Destare (kg)")).toHaveValue("150")
    await panel.getByLabel("Peso bruto en planta (kg)").fill("14700")
    await panel.getByRole("button", { name: "Registrar recepción" }).click()
    await expect(panel).toBeHidden()
    const cargas = page.getByRole("region", { name: "Cargas del lote y su recepción" })
    await expect(cargas.getByText("-300.00 kg").or(cargas.getByText("-300,00 kg"))).toBeVisible()
    await expect(cargas.getByText("fuera de tolerancia")).toHaveCount(0)
    await expect(page.getByText("Recibido parcial")).toBeVisible()
    await expect(page.getByText("1 de 2")).toBeVisible()

    // Corregir a 14 650 (−2,33 %): se resalta fuera de tolerancia
    await cargas.getByRole("button", { name: "Corregir" }).click()
    const correccion = page.getByRole("dialog", { name: "Corregir recepción" })
    await correccion.getByLabel("Peso bruto en planta (kg)").fill("14650")
    await correccion.getByRole("button", { name: "Guardar corrección" }).click()
    await expect(correccion).toBeHidden()
    await expect(cargas.getByText(/fuera de tolerancia/)).toBeVisible()
    const kardex = page.getByRole("region", { name: "Kardex de materia prima del lote" })
    await expect(kardex.getByText("Recepción en planta")).toBeVisible()
    await expect(kardex.getByText("Corrección de la recepción")).toBeVisible()
  } finally {
    await anularLote(request, loteId)
  }
})

test("O-E3.4 un curado se abre con lo recibido y al cerrarlo descuenta la pérdida por secado", async ({
  page,
  request,
}) => {
  const { loteId, accessToken } = await loteConCompra(request, ADMIN)
  const headers = { Authorization: `Bearer ${accessToken}` }
  try {
    // Las 2 cargas llegan a planta sin diferencia: 2 × (15 000 − 150) = 29 700 kg netos
    const detalle = (await (await request.get(`/api/v1/planta/lotes/${loteId}`, { headers })).json()) as {
      lote: { codigo: string }
      cargas: { cargaId: string }[]
    }
    const plantas = (await (
      await request.get("/api/v1/planta/plantas", { headers, params: { activo: true, size: 1 } })
    ).json()) as { content: { id: string }[] }
    for (const c of detalle.cargas) {
      const r = await request.put(`/api/v1/planta/recepciones/${randomUUID()}`, {
        headers,
        data: { cargaId: c.cargaId, plantaId: plantas.content[0]?.id, fechaHora: new Date().toISOString(), kgBruto: 15000 },
      })
      expect(r.ok(), await r.text()).toBeTruthy()
    }

    await entrarPorPantalla(page, ADMIN)
    await page.getByRole("link", { name: "Recepción en planta" }).click()
    await page.getByRole("button", { name: "Nuevo curado" }).click()
    const panel = page.getByRole("dialog", { name: "Nuevo curado" })
    const opcion = panel.getByRole("option", { name: new RegExp(`^${detalle.lote.codigo} `) })
    await panel.getByLabel("Lote", { exact: true }).selectOption({ label: (await opcion.textContent()) ?? "" })
    await expect(panel.getByLabel("Kg que entran")).toHaveValue("29700")
    await panel.getByRole("button", { name: "Abrir curado" }).click()
    await expect(panel).toBeHidden()

    const abierto = page.getByRole("listitem").filter({ hasText: detalle.lote.codigo })
    await abierto.getByRole("button", { name: "Cerrar curado" }).click()
    const cierre = page.getByRole("dialog", { name: "Cerrar curado" })
    await cierre.getByLabel("Peso de salida (kg)").fill("28215")
    await cierre.getByRole("button", { name: "Cerrar curado" }).click()
    await expect(cierre).toBeHidden()

    // El lote vuelve a "Recibido" con el stock descontado (29 700 − 1 485)
    await page.getByLabel("Estado").selectOption("Todos")
    await page.getByLabel("Buscar").fill(detalle.lote.codigo)
    await page.getByRole("link", { name: detalle.lote.codigo, exact: true }).click()
    await expect(page.locator("[data-campo=stock]")).toHaveText(/28.215\.00 kg/)
    await expect(page.getByRole("region", { name: "Curados del lote" }).getByText(/1.485\.00 kg/)).toBeVisible()
  } finally {
    await anularLote(request, loteId)
  }
})
