# ERP Agroguadalupe — Fase 2: Planta e Inventario (contexto funcional)

> Documento funcional para planificar el siguiente módulo del sistema de **Agroexportadora Guadalupe S.A.C.**
> Solo trata procesos y reglas de negocio. **No define nada técnico**: el stack, la arquitectura y las
> convenciones son las del proyecto existente App Garlic y se respetan tal cual.
> Versión 2 — 2026-12-02. Incorpora las **respuestas del cliente al cuestionario** (sección 3).
> Lo marcado como **[POR ACLARAR]** sigue abierto (sección 10).

---

## 1. Contexto

- Agroexportadora Guadalupe es una empresa nueva que exporta principalmente **ajo**, y también **páprika**
  (procesada en planta propia) y **uva y mandarina** (procesadas por un tercero bajo maquila).
  Además **presta servicio de maquila** a otras empresas en su planta.
- Volumen: **20 contenedores** en la campaña actual y **40** proyectados para la próxima.
  Planta: **8 a 10 t/día** hoy, **15 a 20 t/día** proyectadas.
- Destinos: México, Estados Unidos, Colombia y Canadá.
- La operación es en buena parte **empírica**: hoy el stock disponible se conoce "preguntando un aproximado a la
  ingeniera de planta", la venta nacional del descarte no se registra y la merma de peso "se sobreentiende".
- Principio rector: **registrar solo lo que sirve para decidir**. Cada dato que se pida debe tener un dueño y un uso.

### Personas

| Persona | Rol | Usaría el sistema |
|---|---|---|
| Cristian Flores | Comercial: ventas y compras. **Aprueba** compras, pagos y ventas | Sí |
| Dionelly Montalvo | Comercial: ventas y compras. **Aprueba** compras, pagos y ventas | Sí |
| Heber Quiroz | Administrativo | Sí |
| Joyce | Jefa de operaciones y certificaciones | Sí |
| Miguel | Apoyo de Heber y Joyce | — |
| Ingeniera de planta | Conoce el avance y el stock de planta (mencionada en 5.5) | **[POR ACLARAR]** |

## 2. Lo que ya existe (App Garlic = Fase 1, en uso)

App Garlic cubre la **compra de ajo en campo hasta la materia prima puesta en packing**: lote de campo con código
correlativo por campaña (`LOTE 001`…), evaluaciones de calidad por muestra (clases de calidad, calibres que suman
100 %, sensoriales, daños, sanidad, fotos), fijación de precio (técnico y pactado), cargas por camión (kg, empaques,
destare), gastos vinculados, pagos y saldo al agricultor, y los costos **C.U. materia prima** y **C.U. puesto en
packing** sobre kg netos. Los catálogos son configurables por el cliente y están separados **por cultivo**.

**El costo puesto en packing es el punto de partida de la Fase 2**: el costo de cada caja exportada parte de ahí.

## 3. Lo que dijo el cliente (resumen del cuestionario)

### 3.1 Lo que más le duele (1.3, 1.4 y 8.1) — en sus palabras, en orden

1. Reporte de **proceso diario** de planta (por lote ingresado) y avance de procesos.
2. Reporte de la **planilla de trabajadores** (mano de obra de planta).
3. **Inventario valorizado** y actualizado de materia prima, materiales e insumos.
4. **Seguimiento de ventas**.
5. Control de **cuentas por cobrar y por pagar**.
6. Control de **gastos, flujo de caja y finanzas**; también estado de resultados, ratios financieros e indicadores
   de gestión.

### 3.2 Recepción

- Planta **propia** para ajo y páprika. Uva y mandarina las procesa un **tercero** (cobra por caja, materiales aparte).
- Cuando Guadalupe **presta maquila** a otros, cobra **solo por caja**.
- Costeo actual en planta propia: **por caja + jornales usados por cada contenedor**.
- El pesaje en planta se hace **a veces**; quieren que sea protocolo siempre.
- Hay un **área de recepción de MP**; el ajo entra a proceso directo o en **1 a 2 días**.
- Al recibir anotan: **peso de ingreso, reporte de calidad, foto de la balanza grande y cantidad de mallas o jabas**.
- Los lotes de campo **a veces se mezclan** en proceso.

### 3.3 Proceso real

| # | Paso | Duración | Qué se anota hoy |
|---|---|---|---|
| 1 | Curado o secado | 1 día | Peso de ingreso y peso de salida |
| 2 | Limpieza, selección, calibrado y encajado | 1 a 2 días | Cajas o kg hechos **por cada trabajador y por calibre** |
| 3 | Pesado | Un par de horas | Se pesa cada caja |
| 4 | Paletizado | Un par de horas | Por **variedad, presentación y calibre**; suele haber **1 a 3 pallets mixtos por contenedor** |
| 5 | Despacho de contenedor | 1 hora | Calibre y **posición de cada pallet en el contenedor**, protocolo de despacho y **packing list según el carguío** |

- Capacidad: 8 a 10 t/día (proyección 15 a 20 t/día).
- Pago al personal de planta: **por día, por caja, por kg y por horas** (combinados).
- Empacan **usualmente con la venta ya cerrada**.
- Algunos clientes piden **etiqueta propia** y **certificados de calidad**.

### 3.4 Producto terminado

**Calibres** (diámetro; los rangos cambian según "MEDIO" o "ENTERO" **[POR ACLARAR]**):

| Calibre | MEDIO | ENTERO |
|---|---|---|
| C5 | 45–55 mm | 50–59 mm |
| C6 | 55–65 mm | 60–69 mm (escrito "60-9") |
| C7 | 65 mm a más | 70 mm a más |
| CB | Todos los calibres juntos | Todos los calibres juntos |

**Categorías y presentaciones:**

| Categoría | Presentación |
|---|---|
| CAT 1 | Suelto en caja |
| CAT 1 | Mallitas tubulares de 3, 4 o 5 bulbos, en caja |
| CAT 1 | Bolsa de malla de 5 lb (2.268 kg) |
| CAT B | Suelto en saco de malla |
| CAT B | Suelto en caja |
| INDUSTRIAL | Suelto en saco de malla |

**Empaques:** caja de 10 kg, caja de 13.60 kg, saco de malla de 20 kg y de 25 kg. Las cajas llevan etiqueta.

**Pallets y contenedor:**

| Empaque | Por pallet | Pallets por contenedor | Por contenedor |
|---|---|---|---|
| Caja 10 kg | 130 cajas | 20 | 2 300 cajas **[POR ACLARAR: 130 × 20 = 2 600]** |
| Caja 13.60 kg | 90 cajas | 20 | 1 800 cajas |
| Saco de malla 25 kg | 48 sacos | 20 | 960 sacos (24 t) |
| Saco de malla 20 kg | 60 sacos | 20 | 1 200 sacos (24 t) |

### 3.5 Merma, descarte y reproceso

- Rendimiento: **70 % a 80 %** de lo que llega termina exportable.

| Tipo | ¿Se pesa? | Qué se hace hoy |
|---|---|---|
| Pérdida de peso por secado | Sí | "Ingresa como MP con precio de la compra" **[POR ACLARAR]** |
| Descarte por abierto o dañado | Sí | Se vende en el mercado local o se **reprocesa** para sacar CAT B o industrial |
| Paja | Sí | Se bota |
| Merma de peso | No | Se asume dentro del costo, pero **no se calcula** |

- El descarte se vende al **mercado local o a otro exportador**. **No se registra**, pero quieren un **reporte de
  venta nacional**.

### 3.6 Almacén e insumos

- Hay un **área de producto terminado**; el producto espera **1 a 3 días** como máximo. Necesitaría frío, pero
  normalmente no se usa.
- Insumos: cajas (Lima), mallas (**importación propia**), etiquetas, pallets de madera, esquineros y zunchos (Lima),
  grapas, artículos de oficina, tocas. **Se han quedado sin etiquetas, pallets y esquineros/zunchos.**
- Stock disponible hoy: **se pregunta un aproximado a la ingeniera de planta**.

### 3.7 Trazabilidad, reclamos y permisos

- Ningún cliente ha pedido trazabilidad hasta el agricultor, pero "sería bueno". **Sí quieren QR** en cajas o pallets.
- Han tenido reclamos en destino; se resolvieron con **descuento**.
- La tabla de permisos por persona (7.1) **quedó en blanco**. Aprueban compras, pagos y ventas: Cristian Flores y
  Dionelly Montalvo.

## 4. Qué cambia respecto al plan original

1. **Multicultivo y maquila.** No es solo ajo. La planta procesa ajo y páprika, y además presta maquila a terceros.
   El modelo de planta, producto terminado e inventario debe servir para **varios cultivos** y distinguir producto
   **propio** de producto **de terceros en maquila** (que no es inventario de Guadalupe y se cobra por caja).
2. **Mano de obra (tareo) entra en la Fase 2.** Ya registran producción por trabajador y calibre, y pagan por día,
   caja, kg u horas. El "reporte de planilla" que piden es **control de jornales y destajo para costear y pagar**,
   no la planilla legal (que sigue con el contador).
3. **Reproceso.** El descarte puede volver a proceso para obtener CAT B o industrial.
4. **Producto terminado = cultivo + variedad + categoría + presentación + calibre + empaque.** El calibre en planta
   (C5, C6, C7, CB) **no es el mismo** que el de la evaluación de campo; se necesita su propio catálogo, con rangos
   en mm según MEDIO/ENTERO.
5. **Inventario valorizado** de materia prima, producto terminado, materiales e insumos es prioridad del cliente,
   no un extra.
6. **Venta nacional del descarte** debe registrarse (al menos como salida de inventario con precio y comprador).
7. **Despacho y packing list** están muy cerca de lo que hoy hace planta (posición del pallet y packing list según
   carguío). Quedan en la Fase 3, pero los pallets de la Fase 2 deben dejarlos preparados.
8. **Las finanzas son la otra gran prioridad del cliente** (CxC, CxP, gastos, flujo de caja, EERR, ratios). Ver la
   decisión de orden de fases en la sección 9.

## 5. Proceso completo (ajustado)

| # | Paso | Qué se registra | Fase |
|---|---|---|---|
| 1 | Compra en campo | Lote, evaluación, precio, cargas, gastos, pagos | 1 (existe) |
| 2 | Recepción en planta | Peso de ingreso (obligatorio), mallas o jabas, foto de balanza, calidad de llegada | **2** |
| 3 | Pedido del cliente | Cliente, producto, calibres, empaque, cantidad, precio, fecha de embarque, etiqueta propia | 3 |
| 4 | Curado o secado | Peso de entrada y de salida → pérdida por secado | **2** |
| 5 | Proceso y encajado | Lote de proceso, producción por trabajador y calibre, cajas pesadas, insumos usados | **2** |
| 6 | Merma, descarte y reproceso | Kg por tipo y destino; descarte que vuelve a proceso | **2** |
| 7 | Paletizado y almacén | Pallets con código (mixtos permitidos), stock de producto terminado e insumos | **2** |
| 8 | Despacho | Contenedor, posición de cada pallet, packing list, protocolo de despacho, certificados | 3 |
| 9 | Venta nacional | Descarte o producto vendido localmente o a otro exportador | 3 (salida de inventario en 2) |
| 10 | Cobranza y finanzas | CxC, CxP, gastos, flujo de caja, margen por contenedor, EERR | 4 |

## 6. Alcance funcional de la Fase 2

### 6.1 Incluye

**Recepción en planta**
- Registrar la llegada de cada carga de un lote de campo: fecha, **peso de ingreso (obligatorio)**, mallas o jabas
  recibidas, foto del ticket de balanza y observaciones de calidad.
- Mostrar la diferencia contra el peso de campo (kg y %).
- Recepción de materia prima **de terceros en maquila** (cliente de maquila, producto, cantidad), separada del
  inventario propio.
- Estado del lote de campo en planta: por recibir → recibido → en proceso → procesado.

**Curado o secado**
- Peso de entrada y de salida por lote o grupo de lotes; la diferencia es la **pérdida por secado**, que ahora sí
  se calcula.

**Lote de proceso**
- Crear un lote de proceso por día o corrida, con cultivo, fecha y responsable.
- Indicar qué lotes de campo consume y cuántos kg de cada uno (**uno o varios**: a veces se mezclan).
- Registrar el producto obtenido por **categoría, presentación, calibre y empaque**, en unidades y kg.
- Registrar merma por tipo y su destino; el descarte puede **reprocesarse** (genera producto CAT B o industrial).
- Registrar los insumos consumidos.
- Calcular **rendimiento** (kg exportables ÷ kg ingresados; referencia del cliente: 70 % a 80 %) y **costo por caja
  y por kg**: MP puesta en packing (prorrateada por kg) + mano de obra + insumos.
- Cerrar el lote de proceso: después de cerrado no se edita.
- Para maquila a terceros: registrar cajas producidas por cliente de maquila, para cobrar **por caja**.

**Mano de obra de planta (tareo y destajo)**
- Registro de trabajadores de planta (nombre, documento, modalidad de pago habitual).
- Registro diario por trabajador: horas o días trabajados, y producción (cajas o kg) **por calibre**.
- Tarifas configurables: por día, por hora, por caja y por kg (según la tarea o el calibre **[POR ACLARAR]**).
- **Reporte de planilla** semanal o por período: cuánto se le debe a cada trabajador, y costo de mano de obra por
  lote de proceso y por contenedor.
- No incluye planilla legal (boletas, AFP, ESSALUD, PLAME): sigue con el contador.

**Producto terminado, pallets y almacén**
- Catálogos: **categorías** (CAT 1, CAT B, INDUSTRIAL), **presentaciones** (suelto en caja, mallitas tubulares,
  bolsa de malla 5 lb, saco de malla), **calibres de planta** (C5, C6, C7, CB, con rangos en mm según MEDIO/ENTERO)
  y **empaques** (caja 10 kg, caja 13.60 kg, saco 20 kg, saco 25 kg), con capacidad por pallet (130, 90, 60, 48).
- Armar **pallets** con código propio; normalmente de una sola variedad, presentación y calibre, pero se permiten
  **pallets mixtos**.
- Estado del pallet: en almacén → reservado (Fase 3) → despachado (Fase 3).
- **Stock disponible** por cultivo, categoría, presentación, calibre y empaque, en unidades y kg. Reemplaza "preguntar
  a la ingeniera de planta".
- Salida por **venta nacional** del descarte o producto (comprador, kg, precio), para el reporte de venta nacional.
- Etiqueta imprimible del pallet y de la caja, con **QR** que abre la trazabilidad.

**Materiales e insumos**
- Catálogo de insumos con unidad: cajas, mallas, bolsas, mallitas tubulares, etiquetas, pallets de madera,
  esquineros, zunchos, grapas, tocas, etc.
- Ingresos (compras o importación de mallas) con costo unitario, y consumos desde el lote de proceso.
- Stock actual y **alerta de stock mínimo** (etiquetas, pallets, esquineros y zunchos ya se acabaron antes).

**Inventario valorizado**
- Valor del inventario de **materia prima, producto en proceso, producto terminado, materiales e insumos**, con un
  método de costeo único **[POR ACLARAR: se propone costo promedio]**.

**Reportes de la Fase 2 (lo que pidió ver)**
- **Reporte diario de proceso**: kg ingresados, procesados, exportables, merma por tipo, rendimiento, cajas por
  calibre y presentación, y mano de obra del día, por lote.
- **Avance de procesos**: lotes de campo por estado en planta.
- **Inventario valorizado**.
- **Planilla de planta** por período.
- **Venta nacional**.

**Trazabilidad**
- Desde un pallet o caja (QR): lote de proceso, lotes de campo de origen, agricultor, zona y evaluación.
- Desde un lote de campo: lotes de proceso, pallets y, en la Fase 3, contenedor donde terminó.

**Roles y permisos** (propuesta a confirmar; 7.1 quedó en blanco)

| Perfil | Quién | Registra | Aprueba | No ve |
|---|---|---|---|---|
| Gerencia comercial | Cristian Flores, Dionelly Montalvo | Todo | Compras, pagos, ventas | — |
| Administración | Heber Quiroz, Miguel | Gastos, pagos, insumos, planilla | — | **[POR ACLARAR]** |
| Operaciones | Joyce, ingeniera de planta | Recepción, proceso, tareo, pallets, insumos | Cierre de lotes de proceso | Precios de compra y de venta **[POR ACLARAR]** |
| Evaluador de campo | Usuarios de App Garlic | Lotes y evaluaciones | — | Pagos y ventas |

### 6.2 No incluye (fases posteriores)

- Pedidos, despacho con posición de pallets, packing list, certificados de calidad, documentos de exportación y
  descuentos por reclamo → **Fase 3**.
- CxC, CxP, gastos generales, flujo de caja, margen por contenedor, estado de resultados, ratios e indicadores
  → **Fase 4** (ver sección 9).
- Facturación electrónica e integración con el contador → **Fase 5**.
- Planilla legal y contabilidad formal (siguen con el contador).

### 6.3 Control de calidad: lo cubre otro producto (Cartillas)

Las **inspecciones de calidad** no se construyen en el ERP. Las cubre **Cartillas de Control de Calidad**, un
producto separado (SaaS multiempresa) que se le ofrecerá a Guadalupe como un servicio **aislado**: cartillas
configurables (cabecera, detalle por caja o muestra, defectos, fórmulas, tolerancias y dictamen), llenado en
celular sin conexión, aprobación del supervisor y PDF de cada inspección.

Del cuestionario, esto pasa a Cartillas:
- El **reporte de calidad al recibir** la materia prima en planta (2.5).
- La **inspección de producto terminado** y los **certificados o reportes de calidad** que piden algunos clientes (3.8).
- La evidencia de calidad ante **reclamos** en destino (6.2).

Lo que se queda en el ERP:
- La **evaluación de campo para comprar** (App Garlic), porque alimenta la fijación de precio. No se mueve.
- Recepción, proceso, merma, pallets e inventario: el ERP registra **cantidades, pesos y costos**; Cartillas
  registra **calidad**.

Para que convivan sin depender uno del otro:
- **Mismos códigos**: el ERP es la fuente de los códigos de lote de campo, lote de proceso, pallet y (en la
  Fase 3) contenedor. Las cartillas de Guadalupe deben pedir esos códigos para poder relacionarlas.
- Por ahora no hay conexión automática. A futuro se podría adjuntar el PDF de la cartilla al pallet o al
  contenedor en el ERP, o mostrar el dictamen de calidad en la trazabilidad.
- La merma por calidad se sigue registrando en el ERP (es inventario y costo), aunque su causa se documente en
  una cartilla.

## 7. Conceptos de negocio nuevos

| Concepto | Qué es | Relación |
|---|---|---|
| Cultivo | Ajo, páprika (y uva, mandarina si se registran) | Ya existe en catálogos de App Garlic |
| Recepción | Llegada a planta de una carga | De un lote de campo propio, o de un cliente de maquila |
| Cliente de maquila | Empresa a la que Guadalupe le procesa producto | Su producto no es inventario propio; se cobra por caja |
| Curado | Etapa con peso de entrada y salida | Antes del lote de proceso |
| Lote de proceso | Corrida de proceso en planta | Consume kg de uno o varios lotes de campo |
| Producto terminado | Categoría + presentación + calibre + empaque | Sale de un lote de proceso o de un reproceso |
| Merma | Kg perdidos o descartados, con tipo y destino | Pertenece a un lote de proceso |
| Reproceso | Descarte que vuelve a proceso | Genera CAT B o industrial |
| Trabajador de planta | Persona que trabaja en planta | Tiene tareo diario y producción por calibre |
| Tareo | Horas, días y producción de un trabajador en un día | Costo de mano de obra del lote |
| Pallet | Unidad de almacén y despacho con código | Agrupa cajas; puede ser mixto |
| Insumo / material | Caja, malla, etiqueta, pallet de madera, etc. | Se compra y se consume en proceso |
| Venta nacional | Venta local del descarte o producto | Salida de inventario con comprador y precio |
| Movimiento de inventario | Ingreso, consumo, ajuste o salida | Siempre con motivo y usuario |

## 8. Reglas de negocio candidatas (validar con el cliente)

1. Toda recepción en planta exige **peso de ingreso** (el cliente quiere que sea protocolo).
2. No se puede procesar más kg de un lote de campo de los que se recibieron.
3. Kg ingresados = kg exportables + merma por tipo (con tolerancia a definir); si no cuadra, se avisa.
   Rendimiento fuera de 70 %–80 % se resalta.
4. Un lote de proceso cerrado no se edita.
5. Un pallet suele ser de una sola variedad, presentación y calibre; si es mixto, se marca como mixto.
6. Capacidad por pallet según empaque (130, 90, 60, 48): se avisa si se excede.
7. Todo ajuste de inventario exige motivo y queda registrado con el usuario.
8. El costo por kg empacado arrastra el C.U. puesto en packing de cada lote de campo consumido, prorrateado por kg,
   más mano de obra e insumos.
9. El producto de maquila a terceros no suma al inventario valorizado propio.
10. Insumo bajo su stock mínimo genera alerta.
11. Un lote de campo anulado no puede recibirse ni procesarse.
12. **Redondeo** (igual que la Fase 1, para que la app, la web y los reportes den los mismos números): pesos en kg
    con 2 decimales; precios por kg y C.U. materia prima con 4 decimales; C.U. puesto en packing, costo por caja e
    importes en soles con 2 decimales; redondeo "mitad hacia arriba". Los cálculos nuevos siguen las mismas escalas
    que los de la compra en campo, y los reportes muestran el número que calcula el servidor (no lo recalculan).

## 9. Decisión de orden de fases (a conversar con el cliente)

El cliente pidió tanto **planta e inventario** como **finanzas**. Propuesta:

| Fase | Contenido |
|---|---|
| 2 | Planta e inventario (este documento) |
| 3 | Ventas y despacho: pedidos, despacho con posición de pallets, packing list, certificados, venta nacional completa |
| 4 | Finanzas: gastos, CxC, CxP, flujo de caja, margen por contenedor; luego EERR, ratios e indicadores |
| 5 | Facturación electrónica e integración con el contador |

Alternativa: adelantar un **"finanzas básicas"** (registro de gastos, CxC y CxP) en paralelo a la Fase 2, porque
es lo que más le pesa al cliente y depende poco de planta. Las CxP a agricultores ya existen parcialmente en App
Garlic (saldo por lote). EERR y ratios necesitan la información del contador y van al final.

## 10. Preguntas por aclarar con el cliente

1. ¿Qué significan **MEDIO** y **ENTERO** en los calibres? ¿Son variedades o tipos de ajo?
2. C6 ENTERO dice "60-9 mm": ¿es 60–69 mm?
3. Caja de 10 kg: 130 cajas × 20 pallets = 2 600, pero el contenedor lleva 2 300. ¿Algunos pallets van incompletos
   o son menos cajas por pallet?
4. Pérdida por secado: "ingresa como MP con precio de la compra". ¿Significa que el costo de lo perdido se carga al
   kg que queda?
5. Pago al personal: ¿qué tareas se pagan por día, cuáles por hora, cuáles por caja y cuáles por kg? ¿La tarifa por
   caja cambia según calibre o presentación?
6. ¿Quién registraría en planta (ingeniera de planta, Joyce, otro)? ¿Desde celular, tablet o computadora?
   ¿Hay buena señal en planta?
7. **Páprika**: ¿sigue el mismo proceso que el ajo? ¿Se compra en campo igual (con App Garlic)?
8. **Uva y mandarina** (maquila con un tercero): ¿quieren registrarlas en el sistema? ¿Solo como compra de producto
   terminado y costos?
9. **Maquila a terceros**: ¿qué se le entrega al cliente de maquila (reporte de cajas, liquidación)? ¿Usa
   materiales de Guadalupe o los trae?
10. Reproceso: ¿cuándo se decide reprocesar y quién lo decide?
11. Completar la tabla de permisos (7.1): ¿qué no debería ver cada persona?
12. Inventario valorizado: ¿está de acuerdo con usar **costo promedio**?
13. ¿El protocolo de despacho y los certificados de calidad los maneja Joyce? ¿Qué formato tienen hoy?
    (Si se usa Cartillas, esos formatos son su primera configuración.)

## 11. Cómo trabajar este plan

1. Planificar la Fase 2 con lo de este documento, **marcando lo que dependa de cada pregunta de la sección 10**.
2. Cerrar las preguntas de la sección 10 (pueden ir por mensaje) y la decisión de orden de fases (sección 9).
3. Dividir la Fase 2 en entregas pequeñas que el cliente pueda probar. Orden sugerido según sus prioridades:
   1. Catálogos de planta (categorías, presentaciones, calibres, empaques, insumos, tipos de merma, trabajadores).
   2. Recepción en planta con peso obligatorio + curado.
   3. Lote de proceso con producto terminado, merma y reproceso + **reporte diario de proceso**.
   4. Tareo y destajo + **reporte de planilla de planta**.
   5. Pallets, stock de producto terminado e insumos con alertas.
   6. **Inventario valorizado** y venta nacional.
   7. Etiquetas con QR y trazabilidad.
   8. Maquila a terceros.
   9. Roles y permisos (o desde el inicio, si el cliente lo pide).
4. Cada entrega se valida con el cliente usando datos reales de una campaña.
