# erp-web — convenciones

Web del ERP de Agroexportadora Guadalupe (oficina y tablet de planta). Plan: `docs/erp/PLAN.md`; criterios de cada
entrega: `docs/erp/outcomes/`. Idioma: español en código de dominio, UI y docs.

## Stack
pnpm · React 19 + Vite + TypeScript estricto · React Router 8 (rutas lazy por módulo) · TanStack Query ·
TanStack Table **v9** (`useTable`, `tableFeatures`, `createColumnHelper`; no la API v8) · React Hook Form + Zod 4 ·
Tailwind v4 (tokens de marca en `src/index.css`, desde `design-system/garlic/MASTER.md`) · Phosphor icons ·
openapi-fetch · Vitest · Playwright.
TypeScript se queda en 6.0 hasta que typescript-eslint soporte TS 7.

## Reglas
- **Tipos del API solo generados**: `src/api/schema.d.ts` sale de `garlicbackend/openapi.json` (`pnpm gen:api`).
  Tras cambiar el backend: `./mvnw verify` (regenera el contrato) → `pnpm gen:api` → subir ambos (el CI lo exige).
  Alias de esquemas en `src/api/tipos.ts`.
- Llamadas con `api` (`src/api/cliente.ts`) envueltas en `datos(...)` dentro de hooks de TanStack Query por feature
  (`features/<modulo>/consultas.ts`). El cliente agrega el token y renueva la sesión ante un 401 (`fetchConRefresh`).
- **La web no recalcula reglas de negocio**: muestra lo que calcula el servidor; `src/lib/formato.ts` solo formatea
  (kg y soles 2 decimales; precios y C.U. MP 4; C.U. packing 2).
- Un módulo = una carpeta en `src/features/` + su ruta lazy en `src/app/router.tsx` + su destino en `MENU`
  (`src/app/AppShell.tsx`).
- UI para tablet: objetivos táctiles ≥ 48 px (`min-h-12`), etiqueta visible en cada campo, estados de carga / vacío /
  error en cada pantalla (`components/ui/Estados.tsx`), estados con texto (no solo color).
- Errores del API: ProblemDetail → `ErrorApi`; mostrar `mensajeDeError(e)`.

## Comandos
```bash
pnpm install
pnpm dev          # :5174, proxia /api al backend local :8080 (ERP_BACKEND_URL para otro)
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm e2e          # Playwright (escritorio + tablet). Requiere el backend con perfil dev
```
Los e2e crean sus datos por API con el **administrador E2E del seed dev** (DNI `40000099`, clave `E2eAdmin2026`;
variables `ERP_E2E_ADMIN_DNI` / `ERP_E2E_ADMIN_CLAVE`) y anulan el lote que crean. Un spec por outcome:
`e2e/o-e0-1-login.spec.ts`, …
