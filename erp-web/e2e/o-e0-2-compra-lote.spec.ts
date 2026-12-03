import { expect, test } from "@playwright/test";
import { kg, soles, solesPorKg } from "../src/lib/formato";
import { entrarPorPantalla, loteConCompra, usuarioListo } from "./apoyo";

test("O-E0.2 la compra de un lote se ve con los mismos números que calcula el servidor", async ({
  page,
  request,
}) => {
  const usuario = await usuarioListo(request);
  const { loteId, accessToken } = await loteConCompra(request, usuario);
  const compra = await (
    await request.get(`/api/v1/lotes/${loteId}/compra`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  ).json();
  const r = compra.resumen;
  // Ejemplo del Excel (igual que CompraIT): 29 700 kg netos × 2.80 = 83 160; packing 2.89
  expect(r.cuPacking).toBe(2.89);

  await entrarPorPantalla(page, usuario);
  await page.getByRole("link", { name: "Lotes de campo" }).click();
  await page.getByRole("searchbox", { name: "Buscar lotes" }).fill(`E2E ${loteId.slice(0, 8)}`);
  await page
    .getByRole("row")
    .filter({ hasText: `E2E ${loteId.slice(0, 8)}` })
    .click();
  await expect(page).toHaveURL(new RegExp(`/lotes/${loteId}$`));

  const resumen = page.getByTestId("resumen-compra");
  const esperado: Record<string, string> = {
    kgNetos: kg(r.kgNetos),
    totalMp: soles(r.totalMp),
    totalPagado: soles(r.totalPagado),
    saldo: soles(r.saldo),
    gastosVinculados: soles(r.gastosVinculados),
    costoPacking: soles(r.costoPacking),
    cuMp: solesPorKg(r.cuMp),
    cuPacking: solesPorKg(r.cuPacking, 2),
  };
  for (const [campo, texto] of Object.entries(esperado)) {
    await expect(resumen.locator(`[data-campo="${campo}"]`), campo).toHaveText(texto);
  }
  await expect(page.getByRole("heading", { name: "Cargas (2)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pagos (1)" })).toBeVisible();
  await expect(page.getByText("Pago parcial")).toBeVisible();

  // No dejar el lote de prueba como pendiente de pago en la base local
  await request.post(`/api/v1/lotes/${loteId}/anular`, { headers: { Authorization: `Bearer ${accessToken}` } });
});
