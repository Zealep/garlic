package com.zealep.garlicbackend.permiso;

import com.zealep.garlicbackend.shared.seguridad.UsuarioActual;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Permisos del usuario de la request, resueltos desde la base (no viajan en el JWT: un cambio aplica sin volver a
 * entrar). Cache de 60 s por usuario que se vacia al cambiar un perfil o una asignacion (una sola instancia del
 * backend). Reglas: el administrador tiene todo; un usuario sin perfil asignado tiene todo (como antes de E1).
 * <p>
 * Uso: {@code @PreAuthorize("@permisos.tiene('compra.registrar')")} o {@link #delUsuarioActual()} para omitir
 * datos sensibles en una respuesta.
 */
@Component("permisos")
public class Permisos {

    private static final long TTL_NANOS = TimeUnit.SECONDS.toNanos(60);

    private record Entrada(Set<String> permisos, long expira) {
    }

    private final JdbcClient jdbc;
    private final ConcurrentHashMap<UUID, Entrada> cache = new ConcurrentHashMap<>();

    public Permisos(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public boolean tiene(String codigo) {
        return delUsuarioActual().contains(codigo);
    }

    public Set<String> delUsuarioActual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated()) {
            return Set.of();
        }
        boolean admin = auth.getAuthorities().stream().anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
        // Sin id de usuario (tokens simulados de los tests) = sin perfil
        return UsuarioActual.id().map(id -> de(id, admin)).orElse(Permiso.TODOS);
    }

    public Set<String> de(UUID usuarioId, boolean admin) {
        if (admin) {
            return Permiso.TODOS;
        }
        long ahora = System.nanoTime();
        Entrada e = cache.get(usuarioId);
        if (e == null || ahora - e.expira() > 0) {
            e = new Entrada(consultar(usuarioId), ahora + TTL_NANOS);
            cache.put(usuarioId, e);
        }
        return e.permisos();
    }

    /** Vaciar la cache: se llama al cambiar un perfil o la asignacion de un usuario. */
    public void invalidar() {
        cache.clear();
    }

    private Set<String> consultar(UUID usuarioId) {
        List<Optional<String>> filas = jdbc.sql("""
                        SELECT pp.permiso FROM usuario_perfil up
                        LEFT JOIN perfil_permiso pp ON pp.perfil_id = up.perfil_id
                        WHERE up.usuario_id = :usuario""")
                .param("usuario", usuarioId)
                .query((rs, i) -> Optional.ofNullable(rs.getString(1)))
                .list();
        if (filas.isEmpty()) {
            return Permiso.TODOS;
        }
        return filas.stream().flatMap(Optional::stream).collect(Collectors.toUnmodifiableSet());
    }
}
