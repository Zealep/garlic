import { PlusIcon } from "@phosphor-icons/react/dist/csr/Plus"
import { useState, type FormEvent } from "react"
import type { PerfilAccesoResponse, PermisoResponse } from "@/api/tipos"
import { Cargando, ErrorEstado, Vacio } from "@/components/estados"
import { RegionTabla } from "@/components/tabla-datos"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useEsAdmin } from "@/features/auth/permisos"
import {
  datosDe,
  useAsignaciones,
  useAsignarPerfil,
  useGuardarPerfil,
  usePerfiles,
  usePermisosCatalogo,
  useUsuarios,
} from "./consultas"

/** Perfiles y permisos (E1). Solo el administrador; el servidor lo exige igual. */
export function PerfilesPage() {
  const admin = useEsAdmin()
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-extrabold">Perfiles y permisos</h1>
        <p className="text-muted-foreground">
          Un usuario sin perfil tiene acceso completo. Los cambios aplican al instante, sin volver a entrar.
        </p>
      </header>
      {admin ? (
        <>
          <Alert>
            <AlertDescription>
              La app de compras aún asume acceso completo: asigne perfiles restringidos solo a usuarios del
              ERP.
            </AlertDescription>
          </Alert>
          <MatrizPerfiles />
          <UsuariosYPerfiles />
        </>
      ) : (
        <Alert variant="destructive">
          <AlertDescription>Solo el administrador gestiona perfiles y permisos.</AlertDescription>
        </Alert>
      )}
    </div>
  )
}

function MatrizPerfiles() {
  const permisos = usePermisosCatalogo()
  const perfiles = usePerfiles()
  const guardar = useGuardarPerfil()
  const [verInactivos, setVerInactivos] = useState(false)
  const inactivos = (perfiles.data ?? []).filter((p) => !p.activo).length

  // UI optimista: mientras se guarda, la columna muestra lo enviado (variables de la mutación)
  const lista = (perfiles.data ?? [])
    .filter((p) => verInactivos || p.activo)
    .map((p) =>
      guardar.isPending && guardar.variables.id === p.id ? { ...p, permisos: guardar.variables.permisos } : p,
    )

  const alternar = (perfil: PerfilAccesoResponse, codigo: string, marcado: boolean) => {
    const d = datosDe(perfil)
    const nuevos = marcado ? [...d.permisos, codigo] : d.permisos.filter((p) => p !== codigo)
    guardar.mutate({ ...d, permisos: nuevos })
  }

  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle>
          <h2 className="font-heading text-base font-bold">Perfiles</h2>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
          Marque lo que puede ver o hacer cada perfil.
          {inactivos > 0 ? (
            <Label className="font-normal">
              <Checkbox checked={verInactivos} onCheckedChange={(v) => setVerInactivos(v === true)} />
              Mostrar inactivos ({inactivos})
            </Label>
          ) : null}
        </CardDescription>
        <CardAction>
          <NuevoPerfil />
        </CardAction>
      </CardHeader>
      {guardar.isError ? (
        <CardContent>
          <ErrorEstado error={guardar.error} />
        </CardContent>
      ) : null}
      {permisos.isPending || perfiles.isPending ? (
        <CardContent>
          <Cargando />
        </CardContent>
      ) : permisos.isError || perfiles.isError ? (
        <CardContent className="pb-4">
          <ErrorEstado error={permisos.error ?? perfiles.error} reintentar={() => void perfiles.refetch()} />
        </CardContent>
      ) : perfiles.data.length === 0 ? (
        <CardContent className="pb-4">
          <Vacio texto="Todavía no hay perfiles." />
        </CardContent>
      ) : (
        <RegionTabla titulo="Permisos por perfil">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                scope="col"
                className="h-auto min-w-64 px-4 py-2 text-xs font-semibold text-muted-foreground"
              >
                Permiso
              </TableHead>
              {lista.map((p) => (
                <TableHead key={p.id} scope="col" className="h-auto min-w-32 px-3 py-2 align-top">
                  <EncabezadoPerfil perfil={p} />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {permisos.data.map((permiso) => (
              <FilaPermiso
                key={permiso.codigo}
                permiso={permiso}
                perfiles={lista}
                ocupado={guardar.isPending}
                alternar={alternar}
              />
            ))}
          </TableBody>
        </RegionTabla>
      )}
    </Card>
  )
}

function EncabezadoPerfil({ perfil }: { perfil: PerfilAccesoResponse }) {
  const guardar = useGuardarPerfil()
  const usuarios = perfil.usuarios ?? 0
  return (
    <div className="flex flex-col items-start gap-1 font-normal">
      <span className="font-heading text-sm font-bold">{perfil.nombre}</span>
      <span className="text-xs text-muted-foreground">
        {usuarios === 1 ? "1 usuario" : `${usuarios} usuarios`}
      </span>
      {perfil.activo ? null : <Badge variant="secondary">Inactivo</Badge>}
      <Button
        variant="link"
        size="sm"
        className="h-auto px-0 text-xs"
        disabled={guardar.isPending || (perfil.activo === true && usuarios > 0)}
        title={perfil.activo && usuarios > 0 ? "Quite primero el perfil a sus usuarios" : undefined}
        onClick={() => guardar.mutate({ ...datosDe(perfil), activo: !perfil.activo })}
      >
        {perfil.activo ? "Desactivar" : "Activar"}
      </Button>
    </div>
  )
}

function FilaPermiso({
  permiso,
  perfiles,
  ocupado,
  alternar,
}: {
  permiso: PermisoResponse
  perfiles: PerfilAccesoResponse[]
  ocupado: boolean
  alternar: (perfil: PerfilAccesoResponse, codigo: string, marcado: boolean) => void
}) {
  const codigo = permiso.codigo ?? ""
  return (
    <TableRow>
      <TableHead scope="row" className="h-auto max-w-md min-w-64 px-4 py-2 font-normal whitespace-normal">
        <span className="block text-sm">{permiso.descripcion}</span>
        <span className="block font-mono text-xs text-muted-foreground">{codigo}</span>
      </TableHead>
      {perfiles.map((p) => (
        <TableCell key={p.id} data-label={p.nombre} className="px-3 py-2">
          <Checkbox
            checked={(p.permisos ?? []).includes(codigo)}
            disabled={ocupado || !p.activo}
            aria-label={`${p.nombre}: ${permiso.descripcion}`}
            onCheckedChange={(v) => alternar(p, codigo, v === true)}
          />
        </TableCell>
      ))}
    </TableRow>
  )
}

function NuevoPerfil() {
  const guardar = useGuardarPerfil()
  const [nombre, setNombre] = useState("")
  const crear = (e: FormEvent) => {
    e.preventDefault()
    const n = nombre.trim()
    if (!n) return
    guardar.mutate(
      { id: crypto.randomUUID(), nombre: n, activo: true, permisos: [] },
      { onSuccess: () => setNombre("") },
    )
  }
  return (
    <form onSubmit={crear} className="flex items-center gap-1.5">
      <Label htmlFor="nuevo-perfil" className="sr-only">
        Nombre del perfil nuevo
      </Label>
      <Input
        id="nuevo-perfil"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre del perfil"
        maxLength={80}
        autoComplete="off"
        className="w-44"
      />
      <Button type="submit" variant="outline" disabled={guardar.isPending || !nombre.trim()}>
        <PlusIcon aria-hidden />
        Nuevo perfil
      </Button>
    </form>
  )
}

function UsuariosYPerfiles() {
  const [q, setQ] = useState("")
  const usuarios = useUsuarios(q.trim())
  const perfiles = usePerfiles()
  const asignaciones = useAsignaciones()
  const asignar = useAsignarPerfil()
  const perfilDe = new Map((asignaciones.data ?? []).map((a) => [a.usuarioId, a.perfilId]))
  const activos = (perfiles.data ?? []).filter((p) => p.activo)

  return (
    <Card className="pb-0">
      <CardHeader>
        <CardTitle>
          <h2 className="font-heading text-base font-bold">Usuarios</h2>
        </CardTitle>
        <CardDescription>El administrador tiene siempre todos los permisos.</CardDescription>
        <CardAction>
          <search>
            <Label htmlFor="buscar-usuarios" className="sr-only">
              Buscar usuarios
            </Label>
            <Input
              id="buscar-usuarios"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Nombre o DNI"
              autoComplete="off"
              className="w-44"
            />
          </search>
        </CardAction>
      </CardHeader>
      {asignar.isError ? (
        <CardContent>
          <ErrorEstado error={asignar.error} />
        </CardContent>
      ) : null}
      {usuarios.isPending || asignaciones.isPending ? (
        <CardContent>
          <Cargando />
        </CardContent>
      ) : usuarios.isError || asignaciones.isError ? (
        <CardContent className="pb-4">
          <ErrorEstado
            error={usuarios.error ?? asignaciones.error}
            reintentar={() => void usuarios.refetch()}
          />
        </CardContent>
      ) : (usuarios.data.content ?? []).length === 0 ? (
        <CardContent className="pb-4">
          <Vacio texto="No hay usuarios que coincidan." />
        </CardContent>
      ) : (
        <RegionTabla titulo="Perfil de cada usuario">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {["Usuario", "DNI", "Perfil"].map((c) => (
                <TableHead
                  key={c}
                  scope="col"
                  className="h-8 px-3 text-xs font-semibold text-muted-foreground first:pl-4"
                >
                  {c}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {(usuarios.data.content ?? []).map((u) => {
              const id = u.id ?? ""
              const idSelect = `perfil-${id}`
              return (
                <TableRow key={id}>
                  <TableHead scope="row" className="h-auto py-1.5 pr-3 pl-4 font-medium">
                    <label htmlFor={idSelect}>{u.nombres}</label>
                  </TableHead>
                  <TableCell data-label="DNI" className="px-3 py-1.5 cifra">
                    {u.dni ?? "—"}
                  </TableCell>
                  <TableCell data-label="Perfil" className="px-3 py-1.5">
                    {u.rol === "ADMIN" ? (
                      <Badge variant="exito">Administrador</Badge>
                    ) : (
                      <NativeSelect
                        id={idSelect}
                        value={perfilDe.get(id) ?? ""}
                        disabled={asignar.isPending}
                        onChange={(e) => asignar.mutate({ usuarioId: id, perfilId: e.target.value || null })}
                        className="w-56"
                      >
                        <NativeSelectOption value="">Sin perfil (acceso completo)</NativeSelectOption>
                        {activos.map((p) => (
                          <NativeSelectOption key={p.id} value={p.id}>
                            {p.nombre}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </RegionTabla>
      )}
    </Card>
  )
}
