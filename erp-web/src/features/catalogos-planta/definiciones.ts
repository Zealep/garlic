/**
 * Catálogos de planta (E2, docs/erp/outcomes/E2.md): una definición por catálogo. La página, la tabla y el
 * formulario son genéricos; agregar un catálogo nuevo es agregar una entrada aquí (y su ruta en el backend).
 */

export type Campo =
  | { tipo: "texto"; nombre: string; etiqueta: string; max: number; requerido?: boolean; ayuda?: string }
  | {
      tipo: "numero"
      nombre: string
      etiqueta: string
      decimales: number
      requerido?: boolean
      minimoExclusivo?: boolean
      sufijo?: string
      ayuda?: string
    }
  | { tipo: "siNo"; nombre: string; etiqueta: string; porDefecto: boolean; ayuda?: string }
  | {
      tipo: "opciones"
      nombre: string
      etiqueta: string
      opciones: { valor: string; texto: string }[]
      ayuda?: string
    }
  /** Lista de rangos en mm del calibre (solo calibres). */
  | { tipo: "rangos"; nombre: "rangos"; etiqueta: string }

export interface DefinicionCatalogo {
  /** Segmento de la URL del ERP y del API (`/api/v1/planta/<slug>`). */
  slug: string
  titulo: string
  /** "planta", "categoría"…: para "Nueva planta", "Editar categoría". */
  singular: string
  femenino: boolean
  descripcion: string
  porCultivo: boolean
  /** Trabajadores: persona (documento y nombres) en vez de código y nombre. */
  persona?: boolean
  campos: Campo[]
}

export const TIPOS_DESTINO = [
  { valor: "VENTA", texto: "Venta" },
  { valor: "REPROCESO", texto: "Reproceso" },
  { valor: "DESECHO", texto: "Desecho" },
]

export const TIPOS_DOCUMENTO = [
  { valor: "DNI", texto: "DNI" },
  { valor: "CE", texto: "Carné de extranjería" },
  { valor: "PASAPORTE", texto: "Pasaporte" },
]

export const CATALOGOS: DefinicionCatalogo[] = [
  {
    slug: "plantas",
    titulo: "Plantas",
    singular: "planta",
    femenino: true,
    descripcion: "Planta propia o de un tercero que presta maquila.",
    porCultivo: false,
    campos: [
      {
        tipo: "siNo",
        nombre: "propia",
        etiqueta: "Planta propia",
        porDefecto: true,
        ayuda: "Sin marcar: de un tercero (maquila).",
      },
      { tipo: "texto", nombre: "ubicacion", etiqueta: "Ubicación", max: 200 },
    ],
  },
  {
    slug: "categorias",
    titulo: "Categorías",
    singular: "categoría",
    femenino: true,
    descripcion: "CAT 1, CAT B, industrial. Las exportables cuentan para el rendimiento.",
    porCultivo: true,
    campos: [{ tipo: "siNo", nombre: "exportable", etiqueta: "Exportable", porDefecto: true }],
  },
  {
    slug: "presentaciones",
    titulo: "Presentaciones",
    singular: "presentación",
    femenino: true,
    descripcion: "Cómo se presenta el producto: suelto, mallitas, bolsas de malla.",
    porCultivo: true,
    campos: [
      {
        tipo: "numero",
        nombre: "bulbosPorUnidad",
        etiqueta: "Bulbos por unidad",
        decimales: 0,
        minimoExclusivo: true,
        ayuda: "Mallitas tubulares de 3, 4 o 5 bulbos.",
      },
      {
        tipo: "numero",
        nombre: "pesoUnidadKg",
        etiqueta: "Peso por unidad",
        decimales: 3,
        minimoExclusivo: true,
        sufijo: "kg",
        ayuda: "Ej. bolsa de 5 lb = 2.268 kg.",
      },
    ],
  },
  {
    slug: "calibres",
    titulo: "Calibres",
    singular: "calibre",
    femenino: false,
    descripcion: "Calibres del producto terminado, con sus rangos de diámetro en mm.",
    porCultivo: true,
    campos: [
      {
        tipo: "siNo",
        nombre: "todos",
        etiqueta: "Agrupa todos los calibres",
        porDefecto: false,
        ayuda: "Como CB: no lleva rangos.",
      },
      { tipo: "rangos", nombre: "rangos", etiqueta: "Rangos de diámetro" },
    ],
  },
  {
    slug: "empaques",
    titulo: "Empaques",
    singular: "empaque",
    femenino: false,
    descripcion: "Cajas y sacos de producto terminado, y cuántos entran por pallet.",
    porCultivo: false,
    campos: [
      {
        tipo: "numero",
        nombre: "pesoKg",
        etiqueta: "Peso",
        decimales: 2,
        requerido: true,
        minimoExclusivo: true,
        sufijo: "kg",
      },
      {
        tipo: "numero",
        nombre: "unidadesPorPallet",
        etiqueta: "Unidades por pallet",
        decimales: 0,
        minimoExclusivo: true,
      },
      { tipo: "siNo", nombre: "llevaEtiqueta", etiqueta: "Lleva etiqueta", porDefecto: false },
    ],
  },
  {
    slug: "tipos-merma",
    titulo: "Tipos de merma",
    singular: "tipo de merma",
    femenino: false,
    descripcion: "Pérdidas del proceso: secado, descarte, paja, merma de peso.",
    porCultivo: true,
    campos: [
      { tipo: "siNo", nombre: "sePesa", etiqueta: "Se pesa", porDefecto: true },
      { tipo: "siNo", nombre: "reprocesable", etiqueta: "Se puede reprocesar", porDefecto: false },
    ],
  },
  {
    slug: "destinos-merma",
    titulo: "Destinos de merma",
    singular: "destino",
    femenino: false,
    descripcion: "A dónde va la merma o el descarte.",
    porCultivo: false,
    campos: [{ tipo: "opciones", nombre: "tipo", etiqueta: "Tipo", opciones: TIPOS_DESTINO }],
  },
  {
    slug: "insumos",
    titulo: "Insumos",
    singular: "insumo",
    femenino: false,
    descripcion: "Cajas, mallas, etiquetas, pallets, esquineros, zunchos… El stock llega con el inventario.",
    porCultivo: false,
    campos: [
      {
        tipo: "texto",
        nombre: "unidad",
        etiqueta: "Unidad",
        max: 20,
        requerido: true,
        ayuda: "UND, ROLLO, CAJA…",
      },
      {
        tipo: "numero",
        nombre: "stockMinimo",
        etiqueta: "Stock mínimo",
        decimales: 2,
        ayuda: "Aviso cuando el stock baje de aquí.",
      },
    ],
  },
  {
    slug: "trabajadores",
    titulo: "Trabajadores",
    singular: "trabajador",
    femenino: false,
    descripcion: "Personal de planta. La forma de pago llega con el tareo.",
    porCultivo: false,
    persona: true,
    campos: [],
  },
]

export const catalogoPorSlug = (slug: string | undefined) => CATALOGOS.find((c) => c.slug === slug)
