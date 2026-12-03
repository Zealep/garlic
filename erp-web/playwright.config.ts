import { defineConfig, devices } from "@playwright/test";

/**
 * e2e de los outcomes (docs/erp/outcomes). Requiere el backend local con el perfil dev
 * (`./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`); la web se levanta sola.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:5174",
    trace: "retain-on-failure",
    locale: "es-PE",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
    // tablet de planta en horizontal (Chromium con pantalla táctil)
    {
      name: "tablet",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:5174",
    reuseExistingServer: !process.env.CI,
  },
});
