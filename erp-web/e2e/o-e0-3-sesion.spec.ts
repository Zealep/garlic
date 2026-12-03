import { expect, test } from "@playwright/test";
import { entrarPorPantalla, usuarioListo } from "./apoyo";

test.describe("O-E0.3 La sesión no se corta mientras se trabaja y se cierra de verdad", () => {
  test("un access token vencido se renueva solo y la petición se repite", async ({ page, request }) => {
    const usuario = await usuarioListo(request);
    await entrarPorPantalla(page, usuario);
    await expect(page.getByRole("navigation", { name: "Módulos" })).toBeVisible();

    // El servidor responde 401 a la primera consulta de lotes, como si el token hubiera vencido
    let rechazadas = 0;
    await page.route("**/api/v1/lotes?**", async (route) => {
      if (rechazadas++ === 0) return route.fulfill({ status: 401, json: { title: "Unauthorized" } });
      return route.continue();
    });
    const refresco = page.waitForResponse((r) => r.url().endsWith("/api/v1/auth/refresh") && r.ok());
    await page.getByRole("link", { name: "Lotes de campo" }).click();

    await refresco;
    await expect(page.getByRole("heading", { name: "Lotes de campo" })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page).toHaveURL(/\/lotes$/);
  });

  test("al recargar la página la sesión se recupera", async ({ page, request }) => {
    await entrarPorPantalla(page, await usuarioListo(request));
    await expect(page.getByRole("navigation", { name: "Módulos" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("navigation", { name: "Módulos" })).toBeVisible();
  });

  test("al salir, el refresh token queda revocado", async ({ page, request }) => {
    await entrarPorPantalla(page, await usuarioListo(request));
    await expect(page.getByRole("navigation", { name: "Módulos" })).toBeVisible();
    const refreshToken = await page.evaluate(() => localStorage.getItem("erp.refreshToken"));
    expect(refreshToken).toBeTruthy();

    await page.getByRole("button", { name: "Salir" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem("erp.refreshToken"))).toBeNull();

    const reuso = await request.post("/api/v1/auth/refresh", { data: { refreshToken } });
    expect(reuso.status()).toBe(401);
  });
});
