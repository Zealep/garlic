import type { components } from "./schema";

/** Atajo a los esquemas generados desde garlicbackend/openapi.json (no escribir tipos del API a mano). */
export type Esquemas = components["schemas"];
export type SesionResponse = Esquemas["SesionResponse"];
export type UsuarioSesion = Esquemas["UsuarioSesion"];
export type EmpresaSesion = Esquemas["EmpresaSesion"];
export type LoteResponse = Esquemas["LoteResponse"];
export type CompraLoteResponse = Esquemas["CompraLoteResponse"];
export type PendientePago = Esquemas["PendientePago"];
