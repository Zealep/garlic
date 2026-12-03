package com.zealep.garlicbackend.permiso;

import com.zealep.garlicbackend.permiso.PerfilDtos.AsignacionPerfilResponse;
import com.zealep.garlicbackend.permiso.PerfilDtos.PerfilAccesoRequest;
import com.zealep.garlicbackend.permiso.PerfilDtos.PerfilAccesoResponse;
import com.zealep.garlicbackend.permiso.PerfilDtos.PerfilAsignado;
import com.zealep.garlicbackend.permiso.PerfilDtos.PermisoResponse;
import com.zealep.garlicbackend.shared.exception.BusinessException;
import com.zealep.garlicbackend.shared.exception.ConflictException;
import com.zealep.garlicbackend.shared.exception.NotFoundException;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import com.zealep.garlicbackend.shared.web.Creacion;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Perfiles de acceso de la empresa y su asignacion a usuarios (SQL directo: tablas de union simples). */
@Service
public class PerfilService {

    private final JdbcClient jdbc;
    private final TenantProvider tenant;
    private final Permisos permisos;

    public PerfilService(JdbcClient jdbc, TenantProvider tenant, Permisos permisos) {
        this.jdbc = jdbc;
        this.tenant = tenant;
        this.permisos = permisos;
    }

    public List<PermisoResponse> permisos() {
        return jdbc.sql("SELECT codigo, grupo, descripcion FROM permiso ORDER BY orden, codigo")
                .query(PermisoResponse.class).list();
    }

    public List<PerfilAccesoResponse> listar() {
        UUID empresa = tenant.currentEmpresaId();
        Map<UUID, List<String>> porPerfil = jdbc.sql("""
                        SELECT pp.perfil_id, pp.permiso FROM perfil_permiso pp
                        JOIN perfil p ON p.id = pp.perfil_id JOIN permiso pe ON pe.codigo = pp.permiso
                        WHERE p.empresa_id = :empresa ORDER BY pe.orden""")
                .param("empresa", empresa)
                .query((rs, i) -> Map.entry(rs.getObject(1, UUID.class), rs.getString(2)))
                .list().stream()
                .collect(Collectors.groupingBy(Map.Entry::getKey,
                        Collectors.mapping(Map.Entry::getValue, Collectors.toList())));
        return jdbc.sql("""
                        SELECT p.id, p.nombre, p.descripcion, p.activo,
                               (SELECT count(*) FROM usuario_perfil up WHERE up.perfil_id = p.id) AS usuarios
                        FROM perfil p WHERE p.empresa_id = :empresa ORDER BY p.activo DESC, p.nombre""")
                .param("empresa", empresa)
                .query((rs, i) -> {
                    UUID id = rs.getObject("id", UUID.class);
                    return new PerfilAccesoResponse(id, rs.getString("nombre"), rs.getString("descripcion"),
                            rs.getBoolean("activo"), porPerfil.getOrDefault(id, List.of()), rs.getInt("usuarios"));
                })
                .list();
    }

    /** Crear o reemplazar un perfil (id del cliente: PUT idempotente). */
    @Transactional
    public Creacion<PerfilAccesoResponse> guardar(UUID id, PerfilAccesoRequest r) {
        UUID empresa = tenant.currentEmpresaId();
        Set<String> desconocidos = new TreeSet<>(r.permisos());
        desconocidos.removeAll(Permiso.TODOS);
        if (!desconocidos.isEmpty()) {
            throw new BusinessException("Permisos desconocidos: " + String.join(", ", desconocidos));
        }
        boolean activo = r.activo() == null || r.activo();
        Optional<UUID> empresaDelPerfil = jdbc.sql("SELECT empresa_id FROM perfil WHERE id = :id")
                .param("id", id).query(UUID.class).optional();
        if (empresaDelPerfil.isPresent() && !empresaDelPerfil.get().equals(empresa)) {
            throw new NotFoundException("Perfil", id);
        }
        if (nombreUsado(empresa, id, r.nombre().trim())) {
            throw new ConflictException("Ya existe un perfil con el nombre " + r.nombre().trim());
        }
        boolean creado = empresaDelPerfil.isEmpty();
        if (creado) {
            jdbc.sql("""
                            INSERT INTO perfil (id, empresa_id, nombre, descripcion, activo)
                            VALUES (:id, :empresa, :nombre, :descripcion, :activo)""")
                    .param("id", id).param("empresa", empresa).param("nombre", r.nombre().trim())
                    .param("descripcion", r.descripcion()).param("activo", activo)
                    .update();
        } else {
            if (!activo && usuariosCon(id) > 0) {
                throw new ConflictException("No se puede desactivar: el perfil tiene usuarios asignados");
            }
            jdbc.sql("""
                            UPDATE perfil SET nombre = :nombre, descripcion = :descripcion, activo = :activo,
                                   updated_at = now() WHERE id = :id""")
                    .param("id", id).param("nombre", r.nombre().trim()).param("descripcion", r.descripcion())
                    .param("activo", activo)
                    .update();
            jdbc.sql("DELETE FROM perfil_permiso WHERE perfil_id = :id").param("id", id).update();
        }
        for (String p : r.permisos()) {
            jdbc.sql("INSERT INTO perfil_permiso (perfil_id, permiso) VALUES (:id, :permiso)")
                    .param("id", id).param("permiso", p).update();
        }
        permisos.invalidar();
        PerfilAccesoResponse guardado = listar().stream().filter(x -> x.id().equals(id)).findFirst().orElseThrow();
        return creado ? Creacion.nuevo(guardado) : Creacion.existente(guardado);
    }

    public List<AsignacionPerfilResponse> asignaciones() {
        return jdbc.sql("""
                        SELECT up.usuario_id, up.perfil_id FROM usuario_perfil up
                        JOIN usuario u ON u.id = up.usuario_id WHERE u.empresa_id = :empresa""")
                .param("empresa", tenant.currentEmpresaId())
                .query(AsignacionPerfilResponse.class).list();
    }

    /** Asignar un perfil a un usuario; {@code perfilId} null lo deja sin perfil (acceso completo). */
    @Transactional
    public AsignacionPerfilResponse asignar(UUID usuarioId, UUID perfilId) {
        UUID empresa = tenant.currentEmpresaId();
        boolean existe = jdbc.sql("SELECT count(*) FROM usuario WHERE id = :id AND empresa_id = :empresa")
                .param("id", usuarioId).param("empresa", empresa).query(Long.class).single() > 0;
        if (!existe) {
            throw new NotFoundException("Usuario", usuarioId);
        }
        if (perfilId == null) {
            jdbc.sql("DELETE FROM usuario_perfil WHERE usuario_id = :id").param("id", usuarioId).update();
        } else {
            Boolean activo = jdbc.sql("SELECT activo FROM perfil WHERE id = :id AND empresa_id = :empresa")
                    .param("id", perfilId).param("empresa", empresa).query(Boolean.class).optional()
                    .orElseThrow(() -> new NotFoundException("Perfil", perfilId));
            if (!activo) {
                throw new BusinessException("El perfil esta desactivado");
            }
            jdbc.sql("""
                            INSERT INTO usuario_perfil (usuario_id, perfil_id) VALUES (:usuario, :perfil)
                            ON CONFLICT (usuario_id) DO UPDATE SET perfil_id = EXCLUDED.perfil_id, asignado_en = now()""")
                    .param("usuario", usuarioId).param("perfil", perfilId).update();
        }
        permisos.invalidar();
        return new AsignacionPerfilResponse(usuarioId, perfilId);
    }

    /** Perfil asignado al usuario (para la sesion). */
    public Optional<PerfilAsignado> asignado(UUID usuarioId) {
        return jdbc.sql("""
                        SELECT p.id, p.nombre FROM usuario_perfil up JOIN perfil p ON p.id = up.perfil_id
                        WHERE up.usuario_id = :usuario""")
                .param("usuario", usuarioId).query(PerfilAsignado.class).optional();
    }

    /** Crea los perfiles semilla si la empresa aun no tiene ninguno. */
    @Transactional
    public int sembrar(UUID empresa) {
        long hay = jdbc.sql("SELECT count(*) FROM perfil WHERE empresa_id = :empresa")
                .param("empresa", empresa).query(Long.class).single();
        if (hay > 0) {
            return 0;
        }
        List<Semilla> semillas = new ArrayList<>(Arrays.asList(Semilla.values()));
        for (Semilla s : semillas) {
            UUID id = UUID.randomUUID();
            jdbc.sql("INSERT INTO perfil (id, empresa_id, nombre, descripcion) VALUES (:id, :empresa, :nombre, :descripcion)")
                    .param("id", id).param("empresa", empresa).param("nombre", s.nombre)
                    .param("descripcion", s.descripcion).update();
            for (String p : s.permisos) {
                jdbc.sql("INSERT INTO perfil_permiso (perfil_id, permiso) VALUES (:id, :permiso)")
                        .param("id", id).param("permiso", p).update();
            }
        }
        return semillas.size();
    }

    private boolean nombreUsado(UUID empresa, UUID id, String nombre) {
        return jdbc.sql("SELECT count(*) FROM perfil WHERE empresa_id = :empresa AND lower(nombre) = lower(:nombre) AND id <> :id")
                .param("empresa", empresa).param("nombre", nombre).param("id", id).query(Long.class).single() > 0;
    }

    private long usuariosCon(UUID perfilId) {
        return jdbc.sql("SELECT count(*) FROM usuario_perfil WHERE perfil_id = :id")
                .param("id", perfilId).query(Long.class).single();
    }

    /** Propuesta del funcional §6.1: editable por el administrador; la tabla real depende de la pregunta P11. */
    private enum Semilla {
        GERENCIA("Gerencia comercial", "Ve y registra todo. Aprueba compras, pagos y ventas.", Permiso.TODOS),
        ADMINISTRACION("Administración", "Registra gastos, pagos, insumos y planilla.",
                Set.of(Permiso.PRECIO_VER, Permiso.PAGO_VER, Permiso.COSTO_VER, Permiso.COMPRA_REG,
                        Permiso.PLANTA_CATALOGO, Permiso.PLANTA_PARAMETRO)),
        OPERACIONES("Operaciones", "Recepción, proceso, tareo, pallets e insumos. No ve precios, pagos ni costos.",
                Set.of(Permiso.PLANTA_CATALOGO, Permiso.PLANTA_RECEPCION)),
        EVALUADOR("Evaluador de campo", "Lotes, evaluaciones y compra en campo. No ve pagos.",
                Set.of(Permiso.PRECIO_VER, Permiso.COSTO_VER, Permiso.COMPRA_REG));

        private final String nombre;
        private final String descripcion;
        private final Set<String> permisos;

        Semilla(String nombre, String descripcion, Set<String> permisos) {
            this.nombre = nombre;
            this.descripcion = descripcion;
            this.permisos = permisos;
        }
    }
}
