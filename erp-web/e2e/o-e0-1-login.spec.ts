import { expect, test } from "@playwright/test";
import { entrarPorPantalla, usuarioListo, usuarioTemporal } from "./apoyo";

test.describe("O-E0.1 Entrar con el usuario de App Garlic", () => {
  test("con DNI y clave correctos ve el menú, la empresa y su nombre", async ({ page, request }) => {
    const usuario = await usuarioListo(request);
    await entrarPorPantalla(page, usuario);

    await expect(page.getByRole("navigation", { name: "Módulos" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Lotes de campo" })).toBeVisible();
    await expect(page.getByText(/RUC \d{11}/)).toBeVisible();
    await expect(page.getByRole("heading", { name: `Hola, E2E ERP ${usuario.dni}` })).toBeVisible();
  });

  test("con clave errada ve el mensaje del servidor y no entra", async ({ page, request }) => {
    const usuario = await usuarioListo(request);
    await entrarPorPantalla(page, { dni: usuario.dni, clave: "equivocada" });

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("con clave temporal se le obliga a cambiarla antes de ver el menú", async ({ page, request }) => {
    const usuario = await usuarioTemporal(request);
    await entrarPorPantalla(page, usuario);

    await expect(page).toHaveURL(/\/cambiar-clave$/);
    await expect(page.getByText("Su contraseña es temporal")).toBeVisible();
    // no puede saltarse el cambio
    await page.goto("/lotes");
    await expect(page).toHaveURL(/\/cambiar-clave$/);

    await page.getByLabel("Contraseña actual").fill(usuario.clave);
    await page.getByLabel("Nueva contraseña", { exact: true }).fill("NuevaClave2026");
    await page.getByLabel("Repita la nueva contraseña").fill("NuevaClave2026");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();

    await expect(page.getByRole("navigation", { name: "Módulos" })).toBeVisible();
  });
});
