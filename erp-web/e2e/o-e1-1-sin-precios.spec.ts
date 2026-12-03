import { expect, test } from "@playwright/test"
import {
  anularLote,
  asignarPerfil,
  crearPerfil,
  entrarPorPantalla,
  idDeUsuario,
  loteConCompra,
  retirarPerfil,
  usuarioListo,
} from "./apoyo"

test("O-E1.1 un perfil sin precios, pagos ni costos no los ve en el ERP", async ({ page, request }) => {
  const usuario = await usuarioListo(request)
  const usuarioId = await idDeUsuario(request, usuario)
  const { loteId } = await loteConCompra(request, usuario)
  const perfil = await crearPerfil(request, `Operaciones E2E ${loteId.slice(0, 8)}`, [])
  await asignarPerfil(request, usuarioId, perfil)

  try {
    await entrarPorPantalla(page, usuario)
    await expect(page.getByRole("heading", { name: /Hola/ })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Pendientes de pago" })).toHaveCount(0)
    // no es administrador: no ve el módulo de perfiles
    await expect(page.getByRole("link", { name: "Perfiles y permisos" })).toHaveCount(0)

    await page.goto(`/lotes/${loteId}`)
    const resumen = page.getByTestId("resumen-compra")
    await expect(resumen.locator('[data-campo="kgNetos"]')).toHaveText("29,700.00 kg")
    for (const campo of [
      "totalMp",
      "totalPagado",
      "saldo",
      "gastosVinculados",
      "costoPacking",
      "cuMp",
      "cuPacking",
    ]) {
      await expect(resumen.locator(`[data-campo="${campo}"]`)).toHaveCount(0)
    }
    await expect(page.getByRole("heading", { name: "Cargas (2)" })).toBeVisible()
    await expect(page.getByRole("columnheader", { name: "Precio" })).toHaveCount(0)
    await expect(page.getByRole("heading", { name: /Pagos/ })).toHaveCount(0)
    await expect(page.getByRole("heading", { name: /Gastos vinculados/ })).toHaveCount(0)
    await expect(page.getByRole("heading", { name: "Fijación de precio" })).toHaveCount(0)
    await expect(page.getByText("Pago parcial")).toHaveCount(0)
  } finally {
    await retirarPerfil(request, perfil, [usuarioId])
    await anularLote(request, loteId)
  }
})
