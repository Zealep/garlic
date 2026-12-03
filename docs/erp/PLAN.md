# Plan de desarrollo — ERP Agroguadalupe

> Plan para Claude Code. Fecha: 2026-12-03.
> Documento hermano (fuente de verdad funcional): `docs/erp/fase2-planta-inventario.md`
> (antes `ERP-Agroguadalupe-Fase2-Packing-Inventario.md`; mismo contenido). Este plan dice **cómo y en qué orden** se construye;
> el funcional dice **qué** y **por qué**. Si se contradicen, manda el funcional y se pregunta.

---

## 0. Instrucciones para Claude Code

1. Leer primero el `CLAUDE.md` de la raíz (App Garlic), luego `docs/erp/fase2-planta-inventario.md` y este plan.
2. El ERP **no es un proyecto nuevo**: crece sobre App Garlic (mismo repositorio, mismo backend, misma base).
   No romper nada de lo que ya funciona en producción (compras en campo).
3. **Outcome-Driven Development**: cada entrega se define por resultados de negocio con criterios
   Dado/Cuando/Entonces en `docs/erp/outcomes/`, escritos **antes** del código, cada uno con su verificación
   automática. Una entrega está hecha solo cuando sus verificaciones pasan.
4. Antes de decidir algo marcado **[BLOQUEADO Pn]** (depende de la pregunta n de la sección 10 del funcional),
   **preguntar**. Se puede avanzar el resto de la entrega dejando ese punto configurable o aislado.
5. Al terminar cada entrega: actualizar `CLAUDE.md` (estructura, decisiones nuevas) y marcar la entrega en este plan.
6. Idioma: español en dominio, UI, documentación y respuestas (igual que App Garlic).

## 1. Estado de partida

| Pieza | Estado |
|---|---|
| `garlicbackend/` (Spring Boot 4.1, Java 21, PostgreSQL 16, Flyway) | En producción. Lotes, evaluación, compra, catálogos, usuarios, login JWT |
| `garlic_app/` (Flutter, offline-first) | En producción como PWA y APK. Compra en campo |
| Despliegue | Droplet DigitalOcean + Docker Compose + Caddy (`deploy/`) |
| Levantamiento de Fase 2 | Cuestionario respondido por el cliente; 13 preguntas de aclaración pendientes |
| Producto **Cartillas** (calidad) | Producto aparte, otro repositorio. **No se integra ni se comparte código** (ver §2.5) |

## 2. Decisiones técnicas acordadas

### 2.1 Backend: se evoluciona `garlicbackend`
- Monolito modular por feature, como hoy. Los módulos nuevos son paquetes hermanos de `lote`, `evaluacion`,
  `compra`: `planta`, `proceso`, `inventario`, `insumo`, `manoobra`, `maquila`, `reporte` (nombres a confirmar
  por Claude Code siguiendo la convención existente).
- Se mantienen todas las convenciones del `CLAUDE.md`: empresa única de la instalación, Flyway con
  migraciones nuevas, `ddl-auto=validate`, ProblemDetail (400/404/409/422), auditoría, `referenciaActiva` entre
  módulos, baja lógica en catálogos, MapStruct, records, tests unitarios + IT con Testcontainers.
- Los **cálculos oficiales viven en el servidor** (rendimiento, costos, inventario valorizado, planilla).
  Los frontends muestran, no recalculan reglas de negocio.
- Catálogos nuevos con la base genérica existente (`CatalogoCultivoEntity`, `AbstractCatalogoService/Controller`):
  todo por **cultivo** (ajo, páprika…).
- No se renombra `garlicbackend` en esta fase.

### 2.2 Web del ERP: React
- Nueva app web para la oficina y la planta: **React + Vite + TypeScript**, en `erp-web/` dentro del mismo repo
  (monorepo: comparte backend, base, migraciones, usuarios y contrato OpenAPI; Cartillas sí va en otro repo).
- Librerías (decididas 2026-12-03):
  - pnpm, React 19 + Vite + TypeScript estricto.
  - React Router (modo data), TanStack Query, TanStack Table, React Hook Form + Zod.
  - Tailwind v4 + componentes shadcn/ui (Radix), con los tokens de `design-system/garlic/MASTER.md`.
  - `openapi-typescript` + `openapi-fetch` (cliente tipado, sin código generado pesado).
  - Recharts (gráficos) y exceljs (exporta lo que muestra la tabla; los números vienen del servidor).
  - Vitest + Testing Library, Playwright (e2e de outcomes), ESLint + Prettier.
- Sesión: access token en memoria, refresh token en localStorage (igual que la PWA), refresco automático ante 401.
- **Cliente de API generado desde el OpenAPI** de `garlicbackend`. Nada de tipos a mano. Como springdoc está
  apagado en prod, el contrato sale de `garlicbackend/openapi.json` versionado (ver §2.9).
- Estructura:
  ```
  erp-web/
    CLAUDE.md       (convenciones de la web)
    src/app/        (router, layout, providers, guardas de sesión)
    src/api/        (schema.d.ts generado, cliente, hooks de query)
    src/features/   (auth/, lotes/, compras/ … un módulo por feature, como el backend)
    src/components/ (ui compartida)
    e2e/            (Playwright, un spec por outcome)
  ```
- Login contra el `/auth` existente (JWT + refresh). Mismos usuarios que App Garlic.
- Responsive: debe usarse en **tablet en planta** (botones grandes, formularios cortos) y en escritorio en oficina.
- Marca Agroguadalupe: tomar colores y logo de `design-system/garlic/MASTER.md`.

### 2.3 Móvil
- **App Garlic se queda en Flutter**, en mantenimiento. No se migra en esta fase.
- **React Native solo si la planta lo necesita** (sin señal, cámara o escáner de QR). Se decide con la
  respuesta a P6. Mientras tanto, la planta usa `erp-web` en tablet.

### 2.4 Despliegue
- **Por ahora todo es local** (decisión 2026-12-03): no se despliega el ERP en ningún droplet hasta tener un MVP
  más completo. Lo de abajo queda preparado para ese momento.
- `erp-web` se compila a estáticos. **Subdominio propio** (confirmado 2026-12-03): `erp.agroguadalupe.com` en
  producción y `erp.147.182.182.133.sslip.io` en pruebas.
- El subdominio también **proxia `/api`** al backend: mismo origen, sin tocar CORS (en prod está vacío).
  - Pruebas (Caddy): nuevo bloque `erp.{$DOMINIO}` en `deploy/Caddyfile`.
  - Producción (variante nginx, backend en `127.0.0.1:8090`): `deploy/nginx-erp.conf` junto a `nginx-compras.conf`,
    instalado como sitio `erp.conf` del nginx del host con certificado de certbot. El droplet (143.198.121.232,
    1 vCPU / 2 GB) es **compartido** con la web y otra app: no tocar sus sitios. El DNS de agroguadalupe.com está
    en Google/Squarespace (no en DigitalOcean): el registro `erp.` se crea allí.
  - Como la web es estática, no suma memoria; vigilar RAM del backend cuando crezcan los reportes (E4, E8).
  - Publicación: `deploy/publicar-erp.ps1`, análogo a `publicar-web.ps1`.
- Mismo droplet y misma base de datos. Respaldos (`deploy/backup.sh`) cubren todo.

### 2.5 Relación con Cartillas (control de calidad)
- Producto separado, stack y repositorio propios. **No compartir paquetes ni base de datos.**
- El ERP es dueño de los códigos de lote de campo, lote de proceso, pallet y contenedor. Si a futuro se conectan,
  será por API (por ejemplo, adjuntar el PDF de una inspección a un pallet). Fuera del alcance de este plan.

### 2.6 Inventario: un solo kardex desde E3
- Una tabla `movimiento_inventario` para todo: tipo de ítem (MP, producto en proceso, producto terminado, insumo),
  tipo de movimiento (ingreso, consumo, ajuste, salida), cantidad, kg, costo unitario, documento de origen
  (recepción, lote de proceso, pallet, venta nacional, ajuste), usuario y motivo.
- Stock = suma de movimientos; el costo promedio se calcula sobre el kardex. E5, E7 y E8 no crean modelos de stock
  propios: E8 queda casi como un reporte.
- Se crea en E3 (la recepción es el primer ingreso de MP). Los movimientos son inmutables: se corrige con otro
  movimiento (ajuste con motivo).
- El **estado del lote de campo en planta** (por recibir → recibido → en proceso → procesado) se **deriva** de
  recepciones y consumos (vista), no es columna editable. No se toca `lote.estado` (ACTIVO/ANULADO), que usa la app.

### 2.7 Permisos por perfil (E1)
- Hoy solo existe `ROLE_ADMIN` (claim `admin` del JWT). Se agregan tablas de perfil, permiso y perfil-permiso.
- Los permisos se **resuelven por request** desde la base con caché corta (se invalida al cambiar un perfil), no
  viajan en el JWT de 8 h: así un cambio aplica sin desplegar ni esperar a que venza el token.
- `@EnableMethodSecurity` + `@PreAuthorize` con permisos tipo `compra.precio.ver`, `proceso.cerrar`.
  Los datos sensibles (precios, costos, pagos) se omiten en el DTO según permiso, no solo en la pantalla.
- La migración asigna a los usuarios actuales un perfil con todo lo que hoy pueden hacer: **la app Flutter no debe
  recibir ningún 403 nuevo**.

### 2.8 Parámetros de planta
- Tabla `parametro_planta` (por cultivo cuando aplique): tolerancia de peso en recepción, tolerancia de cuadre del
  lote de proceso, rango de rendimiento (70–80 %), etc. Se editan desde `erp-web`; nada hardcodeado.
- Correlativos (lote de proceso, pallet) reutilizan el mecanismo del código `LOTE 001` (por campaña, asignado por el
  servidor, los anulados no liberan número).

### 2.9 CI y contrato de API
- Hoy no hay CI (no existe `.github/`). En E0 se agrega GitHub Actions: backend `./mvnw verify`, app
  `flutter analyze && flutter test`, erp-web `lint`, `typecheck`, `test` y `build`.
- `springdoc-openapi-maven-plugin` escribe `garlicbackend/openapi.json` durante `verify`; el archivo se versiona.
  `erp-web` genera `src/api/schema.d.ts` con `openapi-typescript`. El CI falla si el contrato o el esquema generado
  no están al día (`git diff --exit-code`).

## 3. Hoja de ruta general

| Fase | Contenido | Estado |
|---|---|---|
| 1 | Compra en campo (App Garlic) | ✅ En producción |
| 2 | **Planta e inventario** (este plan, detallado en §4) | ▶ Por iniciar |
| 3 | Ventas y despacho: pedidos, despacho con posición de pallets, packing list, venta nacional completa | Pendiente |
| 4 | Finanzas: gastos, CxC, CxP, flujo de caja, margen por contenedor; luego EERR, ratios, indicadores | Pendiente |
| 5 | Facturación electrónica (PSE/OSE) e integración con el contador | Pendiente |

**Decidido (2026-12-03):** no se adelanta *finanzas básicas*. Primero la Fase 2 completa; gastos, CxC y CxP van
en la Fase 4.

## 4. Fase 2 — Entregas

Cada entrega es desplegable y probable por el cliente. Orden pensado para dar valor pronto (el cliente pidió
primero el reporte diario de proceso y saber su stock).

Leyenda: ✅ se puede hacer ya · ⚠️ se puede empezar, un punto espera respuesta · ⛔ espera respuesta.

### E0 — Fundaciones de la web ✅ — **implementada en local (2026-12-03)**; el despliegue espera al MVP (§2.4)
**Objetivo:** que la oficina entre al ERP con su usuario y vea un esqueleto navegable.
- Proyecto `erp-web/` (React + Vite + TS, §2.2), linters, tests, build en CI.
- CI en GitHub Actions para las tres partes (§2.9).
- `garlicbackend/openapi.json` versionado y generación del cliente de API desde él (script reproducible, §2.9).
- Subdominio `erp.` con proxy de `/api` en Caddy (pruebas) y nginx (producción) (§2.4).
- Login, refresh de token, cierre de sesión, cambio de clave temporal (igual que la app).
- Layout: menú lateral por módulo, cabecera con empresa y usuario, responsive tablet/escritorio.
- Consulta (solo lectura) de **lotes de campo y su compra** para que la oficina vea lo que ya existe.
- Kit de despliegue preparado (sin publicar: el ERP se trabaja en local hasta el MVP).

**Outcomes:** detallados con su verificación en `docs/erp/outcomes/E0.md` (O-E0.1 a O-E0.6).

### E1 — Permisos por perfil (base) ✅ — **implementada en local (2026-12-03)**; outcomes en `docs/erp/outcomes/E1.md`
**Objetivo:** dejar listo el mecanismo de perfiles y permisos que usarán todos los módulos nuevos.
- Perfiles configurables con permisos por acción (ver, registrar, aprobar) y por dato sensible
  (precios de compra, precios de venta, costos, pagos).
- Perfiles semilla según la propuesta del funcional §6.1: Gerencia comercial, Administración, Operaciones,
  Evaluador de campo. El `ADMIN` actual sigue gestionando usuarios.
- Mecanismo según §2.7 (permisos resueltos por request; datos sensibles omitidos en el DTO).
- ⚠️ Qué ve y no ve cada perfil **[BLOQUEADO P11]**: dejarlo como configuración, no como código.

**Outcomes:** (además de los de abajo)
- O-E1.3 Dado un usuario actual de App Garlic, cuando se aplica la migración de perfiles, entonces la app sigue
  funcionando igual (ningún 403 nuevo en los IT existentes).

**Outcomes:**
- O-E1.1 Dado un usuario con perfil Operaciones, cuando consulta un lote, entonces no ve precios ni pagos.
- O-E1.2 Dado un administrador, cuando cambia los permisos de un perfil, entonces el cambio aplica sin desplegar.

### E2 — Catálogos de planta ✅ — **implementada en local (2026-12-03)**; outcomes en `docs/erp/outcomes/E2.md`
**Objetivo:** que el cliente configure su planta antes de registrar operaciones.
- Plantas (propia; maquila de terceros como atributo), categorías (CAT 1, CAT B, INDUSTRIAL), presentaciones
  (suelto en caja, mallitas tubulares 3/4/5 bulbos, bolsa de malla 5 lb, saco de malla), **calibres de planta**
  (C5, C6, C7, CB, con rango en mm), empaques de producto terminado (caja 10 kg, caja 13.60 kg, saco 20 kg,
  saco 25 kg) con **unidades por pallet** (130, 90, 60, 48), tipos de merma, destinos de merma, insumos
  (con unidad y stock mínimo), trabajadores de planta.
- Administración en `erp-web` (tablas con alta, edición, baja lógica y reactivación).
- ⚠️ Los rangos en mm dependen de "MEDIO/ENTERO" **[BLOQUEADO P1]** y C6 ENTERO **[P2]**: modelar el rango como
  dato del calibre con una dimensión opcional, sin asumir qué es. *(Hecho así: la semilla carga MEDIO/ENTERO como
  dato editable; al responder P1/P2 se corrige el dato, no el código.)*

**Outcomes:**
- O-E2.1 Dado el catálogo vacío, cuando se carga la semilla de producción, entonces existen las categorías,
  presentaciones, calibres, empaques y tipos de merma que el cliente indicó en el cuestionario.
- O-E2.2 Dado un catálogo nuevo agregado por el cliente (ej. otra presentación), cuando se registra un proceso,
  entonces aparece como opción sin cambiar código.

### E3 — Recepción en planta y curado ✅ — **implementada en local (2026-12-03)**; outcomes en `docs/erp/outcomes/E3.md`
**Objetivo:** que todo ajo que llega quede registrado con su peso.
- Recepción por carga de un lote de campo: fecha, **peso de ingreso obligatorio**, mallas o jabas, foto del
  ticket de balanza, observación de calidad (texto libre; la inspección formal es de Cartillas).
- Diferencia contra el peso de campo (kg y %), resaltada si supera una tolerancia configurable.
- Estado del lote de campo en planta: por recibir → recibido → en proceso → procesado (**derivado**, §2.6).
- Curado o secado: peso de entrada y salida → pérdida por secado.
- Se crea el **kardex** (§2.6): cada recepción es un ingreso de MP valorizado con el C.U. puesto en packing.
- Tolerancia de peso en `parametro_planta` (§2.8).
- Pantallas pensadas para tablet; **probar con una tablet real en planta** antes de cerrar la entrega.

**Outcomes:**
- O-E3.1 Dado un lote con 2 cargas en campo, cuando planta recibe una, entonces el lote queda "recibido parcial"
  y muestra la diferencia de peso de esa carga.
- O-E3.2 Dado una recepción sin peso, cuando se intenta guardar, entonces se rechaza (422).
- O-E3.3 Dado un lote anulado, cuando se intenta recibir, entonces se rechaza (409).

### E4 — Lote de proceso, producto terminado y reporte diario ⚠️
**Objetivo:** el **reporte diario de proceso** que el cliente pidió primero.
- Lote de proceso (por día o corrida): cultivo, planta, responsable, lotes de campo consumidos con kg
  (**uno o varios**; no se puede consumir más de lo recibido).
- Producto obtenido por categoría, presentación, calibre y empaque (unidades y kg).
- Merma por tipo y destino; **reproceso** del descarte que genera CAT B o industrial.
- Cuadre: kg ingresados = kg exportables + merma (tolerancia configurable). Rendimiento, resaltado si sale de
  70 %–80 % (configurable).
- Cierre del lote de proceso (inmutable).
- **Reporte diario de proceso** y **avance de procesos** en `erp-web`, exportables a Excel.
- Costeo: costo por kg y por caja = MP puesta en packing prorrateada por kg + insumos (la mano de obra entra en E6).
- ⚠️ Cómo se costea la pérdida por secado **[BLOQUEADO P4]** y quién decide el reproceso **[P10]**.

**Outcomes:**
- O-E4.1 Dado 2 lotes de campo recibidos, cuando se crea un lote de proceso que consume parte de cada uno,
  entonces el costo de la MP se prorratea por kg y el saldo por procesar de cada lote se actualiza.
- O-E4.2 Dado un lote de proceso cuyos kg no cuadran fuera de tolerancia, cuando se intenta cerrar, entonces
  se avisa y exige observación.
- O-E4.3 Dado un día con procesos registrados, cuando se abre el reporte diario, entonces muestra kg
  ingresados, exportables, merma por tipo, rendimiento y cajas por calibre y presentación.

### E5 — Pallets y stock de producto terminado ✅
**Objetivo:** que el cliente sepa cuánto tiene para vender sin preguntarle a nadie.
- Pallets con código correlativo por campaña; normales (una variedad, presentación y calibre) o **mixtos**.
- Aviso si se excede la capacidad por pallet del empaque.
- Estados: en almacén → reservado (Fase 3) → despachado (Fase 3).
- **Stock disponible** por cultivo, categoría, presentación, calibre y empaque (unidades y kg), desde el kardex.
- Salida por **venta nacional** (comprador, kg, precio) y ajustes con motivo obligatorio.
- ⚠️ Aclarar 2 300 vs 2 600 cajas por contenedor **[P3]**: solo afecta un dato de catálogo.

**Outcomes:**
- O-E5.1 Dado un lote de proceso cerrado con 500 cajas C6, cuando se arman 4 pallets de 130 cajas, entonces el
  sistema avisa que el último excede o queda incompleto y el stock muestra lo paletizado y lo suelto.
- O-E5.2 Dado un ajuste de inventario sin motivo, cuando se guarda, entonces se rechaza.

### E6 — Mano de obra: tareo, destajo y planilla de planta ⛔
**Objetivo:** el **reporte de planilla** y el costo de mano de obra por lote y contenedor.
- Tareo diario por trabajador: días, horas y producción (cajas o kg) por calibre.
- Tarifas por día, hora, caja y kg.
- Reporte de planilla por período (cuánto se debe a cada trabajador) y costo de mano de obra por lote de proceso.
- No incluye planilla legal.
- ⛔ Qué tareas se pagan de qué forma y si la tarifa cambia por calibre **[BLOQUEADO P5]**; quién registra y
  desde qué equipo **[P6]**.

### E7 — Insumos y materiales ✅
**Objetivo:** no volver a quedarse sin etiquetas, pallets o esquineros.
- Ingresos de insumos (compra local o importación de mallas) con costo unitario.
- Consumo automático desde el lote de proceso (y manual con motivo).
- Stock actual (kardex) y **alerta de stock mínimo** en el inicio de `erp-web`.

**Outcomes:**
- O-E7.1 Dado un insumo con stock mínimo 200, cuando un consumo lo deja en 150, entonces aparece una alerta.

### E8 — Inventario valorizado ⚠️
**Objetivo:** el **inventario valorizado** de MP, producto en proceso, producto terminado, materiales e insumos.
- Valorización con un único método sobre el kardex. Propuesta: **costo promedio** **[BLOQUEADO P12]**.
- Reporte por tipo de inventario y por producto, exportable a Excel.
- El producto de maquila a terceros no se valoriza.

### E9 — Etiquetas con QR y trazabilidad ✅
**Objetivo:** ubicar el origen de cualquier caja o pallet en segundos.
- Etiqueta imprimible de pallet y de caja con QR.
- El QR abre la ficha de trazabilidad: pallet → lote de proceso → lotes de campo → agricultor, zona y evaluación.
- Trazabilidad inversa: desde un lote de campo, a qué procesos y pallets fue.

**Outcomes:**
- O-E9.1 Dado un pallet armado con cajas de un proceso que mezcló 2 lotes de campo, cuando se escanea su QR,
  entonces se ven ambos lotes con su agricultor.

### E10 — Maquila a terceros ⛔
- Recepción, proceso y cajas producidas para un cliente de maquila, separado del inventario propio, con reporte
  de cajas para cobrar **por caja**.
- ⛔ Qué se le entrega al cliente de maquila y quién pone los materiales **[BLOQUEADO P9]**.

### Páprika y otros cultivos ⚠️
Todo lo anterior se diseña **multicultivo** desde E2. Si la páprika sigue el mismo proceso **[P7]**, no requiere
entrega propia. Uva y mandarina (maquila con un tercero) quedan fuera hasta que el cliente confirme **[P8]**.

## 5. Orden y dependencias

```
E0 ─┬─ E1 ─────────────────────────────┐
    └─ E2 ─ E3 ─ E4 ─┬─ E5 ─ E9         ├─ (todas usan E1)
                     ├─ E7 ─ E8         │
                     ├─ E6 (⛔ P5, P6)   │
                     └─ E10 (⛔ P9)      ┘
```

**Se puede empezar ya:** E0, E1 (mecanismo), E2 (salvo rangos de calibre), E3.
**Después, sin bloqueo:** E4 (salvo costeo del secado), E5, E7, E9.
**Esperan respuestas:** E6, E8 (método), E10.

## 6. Criterios de calidad (todas las entregas)

- Backend: `./mvnw verify` en verde (unitarios + IT con Postgres real). Cada regla de negocio del funcional §8
  tiene su test.
- Web: lint, typecheck, tests unitarios y e2e (Playwright) de los outcomes con pantalla.
- Migraciones Flyway nuevas, idempotentes en datos semilla, probadas desde una base vacía y desde la de producción
  actual (no romper la Fase 1).
- Cada entrega se prueba **en local** con datos reales de una campaña; el ambiente de pruebas y producción se usan
  recién desde el MVP.
- Ningún secreto en el repositorio.

## 7. Antes de escribir código (checklist del usuario)

- [ ] Enviar al cliente las 13 preguntas de aclaración (funcional §10).
- [ ] Acordar con el cliente alcance, presupuesto, cronograma y soporte de la Fase 2 (por entregas).
- [x] Decidir si se adelanta *finanzas básicas* (§3): no, Fase 4.
- [x] Confirmar el subdominio de `erp-web` (§2.4): `erp.agroguadalupe.com`.
- [x] Copiar este plan y el funcional a `docs/erp/` del repo de App Garlic y referenciarlos desde `CLAUDE.md`.
- [ ] Crear el registro DNS `erp.agroguadalupe.com` → IP del droplet de producción.
- [ ] Revisar y aprobar `docs/erp/outcomes/E0.md` antes de que Claude Code escriba código.

## 8. Primer pedido sugerido a Claude Code

> Lee `CLAUDE.md`, `docs/erp/fase2-planta-inventario.md` y `docs/erp/PLAN.md`. Propón la estructura de
> `erp-web/`, las librerías finales y los outcomes de **E0** en `docs/erp/outcomes/`. No escribas código hasta que
> apruebe la propuesta. Luego implementa E0.
