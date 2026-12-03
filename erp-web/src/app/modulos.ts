import type { Icon } from "@phosphor-icons/react"
import { FactoryIcon } from "@phosphor-icons/react/dist/csr/Factory"
import { HouseIcon } from "@phosphor-icons/react/dist/csr/House"
import { PlantIcon } from "@phosphor-icons/react/dist/csr/Plant"
import { ScalesIcon } from "@phosphor-icons/react/dist/csr/Scales"
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/csr/ShieldCheck"

/**
 * Módulos del ERP: ruta, destino del menú y carga diferida. `cargar` se usa en la ruta (lazy) y para precargar
 * el módulo al pasar el mouse o el foco por el menú (react-best-practices: bundle-preload).
 * Cada entrega nueva (E2, E3…) agrega aquí su módulo.
 */
export interface Modulo {
  ruta: string
  texto: string
  icono: Icon
  cargar: () => Promise<unknown>
  /** Solo lo ve el administrador (el servidor igual lo exige). */
  soloAdmin?: boolean
}

export const cargarInicio = () => import("@/features/inicio/InicioPage")
export const cargarLotes = () => import("@/features/lotes/LotesPage")
export const cargarLoteDetalle = () => import("@/features/lotes/LoteDetallePage")
export const cargarPlanta = () => import("@/features/planta/PlantaPage")
export const cargarLotePlanta = () => import("@/features/planta/LotePlantaPage")
export const cargarCatalogosPlanta = () => import("@/features/catalogos-planta/CatalogosPlantaPage")
export const cargarPerfiles = () => import("@/features/perfiles/PerfilesPage")

export const MODULOS: Modulo[] = [
  { ruta: "/", texto: "Inicio", icono: HouseIcon, cargar: cargarInicio },
  { ruta: "/lotes", texto: "Lotes de campo", icono: PlantIcon, cargar: cargarLotes },
  { ruta: "/planta", texto: "Recepción en planta", icono: ScalesIcon, cargar: cargarPlanta },
  {
    ruta: "/catalogos-planta",
    texto: "Catálogos de planta",
    icono: FactoryIcon,
    cargar: cargarCatalogosPlanta,
  },
  {
    ruta: "/perfiles",
    texto: "Perfiles y permisos",
    icono: ShieldCheckIcon,
    cargar: cargarPerfiles,
    soloAdmin: true,
  },
]
