#!/usr/bin/env node
/**
 * El API que usa la app de compras (Flutter) está congelado: solo se agrega, nunca se cambia ni se quita.
 * Compara dos contratos OpenAPI (anterior y nuevo) y falla si algo que ya existía se rompe:
 *  - una ruta u operación que desaparece;
 *  - un parámetro nuevo obligatorio, o uno opcional que pasa a obligatorio;
 *  - en los esquemas: un campo que desaparece, cambia de tipo o pasa a obligatorio, o un valor de enum que se quita.
 * Uso: node api-compatible.mjs <anterior.json> <nuevo.json>
 */
import { readFileSync } from "node:fs"

const [, , rutaBase, rutaNueva] = process.argv
if (!rutaBase || !rutaNueva) {
  console.error("Uso: node api-compatible.mjs <anterior.json> <nuevo.json>")
  process.exit(2)
}
const base = JSON.parse(readFileSync(rutaBase, "utf8"))
const nuevo = JSON.parse(readFileSync(rutaNueva, "utf8"))
const errores = []
const METODOS = ["get", "put", "post", "delete", "patch"]

const tipo = (s) => (s ? (s.$ref ?? [s.type, s.format, s.items?.$ref ?? s.items?.type].filter(Boolean).join(":")) : "")

for (const [ruta, opsBase] of Object.entries(base.paths ?? {})) {
  const opsNuevas = nuevo.paths?.[ruta]
  for (const m of METODOS) {
    if (!opsBase[m]) continue
    const op = opsNuevas?.[m]
    if (!op) {
      errores.push(`${m.toUpperCase()} ${ruta}: la operación ya no existe`)
      continue
    }
    const antes = new Map((opsBase[m].parameters ?? []).map((p) => [`${p.in}:${p.name}`, p]))
    for (const p of op.parameters ?? []) {
      const previo = antes.get(`${p.in}:${p.name}`)
      if (p.required && !previo?.required) errores.push(`${m.toUpperCase()} ${ruta}: parámetro "${p.name}" ahora es obligatorio`)
      if (previo && tipo(previo.schema) !== tipo(p.schema))
        errores.push(`${m.toUpperCase()} ${ruta}: parámetro "${p.name}" cambió de tipo`)
    }
    if (!opsBase[m].requestBody?.required && op.requestBody?.required && opsBase[m].requestBody === undefined)
      errores.push(`${m.toUpperCase()} ${ruta}: ahora exige cuerpo`)
  }
}

for (const [nombre, sBase] of Object.entries(base.components?.schemas ?? {})) {
  const s = nuevo.components?.schemas?.[nombre]
  if (!s) {
    errores.push(`Esquema ${nombre}: ya no existe`)
    continue
  }
  if (sBase.enum) {
    for (const v of sBase.enum) if (!s.enum?.includes(v)) errores.push(`Esquema ${nombre}: se quitó el valor "${v}"`)
  }
  const reqBase = new Set(sBase.required ?? [])
  for (const [campo, pBase] of Object.entries(sBase.properties ?? {})) {
    const p = s.properties?.[campo]
    if (!p) {
      errores.push(`Esquema ${nombre}: se quitó el campo "${campo}"`)
      continue
    }
    if (tipo(pBase) !== tipo(p)) errores.push(`Esquema ${nombre}.${campo}: cambió de tipo (${tipo(pBase)} → ${tipo(p)})`)
    for (const v of pBase.enum ?? []) if (!p.enum?.includes(v)) errores.push(`Esquema ${nombre}.${campo}: se quitó el valor "${v}"`)
  }
  for (const campo of s.required ?? []) {
    if (!reqBase.has(campo)) errores.push(`Esquema ${nombre}: el campo "${campo}" ahora es obligatorio`)
  }
}

if (errores.length) {
  console.error(`El cambio rompe el API que usa la app de compras (${errores.length}):`)
  for (const e of errores) console.error(`  - ${e}`)
  console.error("Solo se puede agregar (rutas, campos opcionales). Si el cambio es intencional, coordinar una versión nueva de la app.")
  process.exit(1)
}
console.log("API compatible: no se quitó ni cambió nada de lo existente.")
