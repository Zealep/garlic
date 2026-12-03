# erp-web — convenciones

Web del ERP de Agroexportadora Guadalupe (oficina y tablet de planta). Plan: `docs/erp/PLAN.md`; criterios de cada
entrega: `docs/erp/outcomes/`. Idioma: español en código de dominio, UI y docs.

## Stack
pnpm · React 19 + Vite + TypeScript estricto · React Router 8 (rutas lazy por módulo) · TanStack Query ·
TanStack Table **v9** (`useTable`, `tableFeatures`, `createColumnHelper`; no la API v8) · React Hook Form + Zod 4 ·
Tailwind v4 + **shadcn/ui** (estilo radix-nova, `components.json`; tema de marca en `src/index.css` sobre las
variables de shadcn, desde `design-system/garlic/MASTER.md`) · Phosphor icons · openapi-fetch · Vitest · Playwright.
TypeScript se queda en 6.0 hasta que typescript-eslint soporte TS 7.

## Reglas
- **Tipos del API solo generados**: `src/api/schema.d.ts` sale de `garlicbackend/openapi.json` (`pnpm gen:api`).
  Tras cambiar el backend: `./mvnw verify` (regenera el contrato) → `pnpm gen:api` → subir ambos (el CI lo exige).
  Alias de esquemas en `src/api/tipos.ts`.
- Llamadas con `api` (`src/api/cliente.ts`) envueltas en `datos(...)` dentro de hooks de TanStack Query por feature
  (`features/<modulo>/consultas.ts`). El cliente agrega el token y renueva la sesión ante un 401 (`fetchConRefresh`).
- **La web no recalcula reglas de negocio**: muestra lo que calcula el servidor; `src/lib/formato.ts` solo formatea
  (kg y soles 2 decimales; precios y C.U. MP 4; C.U. packing 2).
- Un módulo = una carpeta en `src/features/` + su `cargar` y destino en `MODULOS` (`src/app/modulos.ts`) + su ruta
  lazy en `src/app/router.tsx` (el menú precarga el módulo al pasar el mouse o el foco).
- UI **compacta** (pedido del usuario 2026-12-03): letra base 14 px, controles h-8 con mouse y h-10 en táctil (`pointer-coarse:`), etiqueta visible en cada
  campo, estados de carga / vacío / error en cada pantalla (`components/estados.tsx`), estados con texto (no solo
  color; Badge con variantes `exito`, `aviso`, `destructive`).

## UI y skills (obligatorio en todo trabajo web)
Antes de escribir UI usar las skills: **vercel-react-best-practices**, **modern-web-guidance** (buscar la guía del
patrón: tabla, formulario, diálogo…), **frontend-design** / **ui-ux-pro-max** y la marca de `MASTER.md`.
- **shadcn primero**: agregar componentes con `pnpm dlx shadcn@latest add <comp>` (quedan en `src/components/ui/`,
  se pueden editar: ya llevan ajustes de tamaño y textos en español). Componentes propios de la app en
  `src/components/` (`estados`, `kpi`, `campo-clave`, `tabla-datos`). `cn` desde `@/lib/utils`.
- **Íconos**: import directo `@phosphor-icons/react/dist/csr/<Nombre>` con el export `<Nombre>Icon` (nunca el barril).
- **Tablas**: `RegionTabla` (región con nombre, caption, encabezado fijo; bajo 600 px las filas se apilan) + Table
  de shadcn; primera columna `<TableHead scope="row">`, celdas con `data-label`; con teclado se navega por enlace,
  no por la fila.
- **Formularios**: `Field`/`FieldLabel`/`FieldError` de shadcn; ids y `autoComplete` correctos (`username`,
  `current-password`, `new-password`); contraseñas con `CampoClave` ("Mostrar"), sin campo "repita".
- **Carga**: `Spinner` (`<progress>` accesible) o `Cargando`. Render condicional con ternario, no `&&`.
- `localStorage`: claves versionadas (`erp:v1:...`) y escritura en try/catch.
- **Navegadores** (sugerido, por confirmar): Baseline *ampliamente disponible*; lo más nuevo solo con respaldo.
- Errores del API: ProblemDetail → `ErrorApi`; mostrar `mensajeDeError(e)`.
- **Catálogos de planta (E2)**: `features/catalogos-planta/definiciones.ts` describe cada catálogo (campos, tipo,
  por cultivo); página, tabla y formulario son genéricos. Un catálogo nuevo = una entrada ahí + sus rutas en el
  backend. Navegación entre catálogos con enlaces y `aria-current` (no tablist); alta y edición en `Sheet`.
- **Recepción en planta (E3)**: `features/planta/` (lotes por estado, detalle con cargas, curados y kardex,
  parámetros). Todas sus consultas cuelgan de la clave `["planta", …]` y cada escritura invalida el bloque
  completo (estado, stock y curados cambian juntos). Foto del ticket con `<input type="file" accept="image/*"
  capture="environment">`; se ve bajándola como blob (lleva token). Confirmaciones destructivas con `AlertDialog`.
- **Permisos (E1)**: el servidor decide y omite lo sensible; la web solo oculta. `usePermiso(PERMISO.x)` y
  `useEsAdmin()` (`features/auth/permisos.ts`); los permisos llegan en la sesión y se refrescan con `/auth/yo`
  (`useRefrescoDeSesion`). Una consulta que exige permiso se monta solo si lo tiene (evita 403). Módulo solo para
  administrador: `soloAdmin: true` en `MODULOS`. Un permiso nuevo: enum `Permiso` + migración + `PERMISO`.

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
