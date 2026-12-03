package com.zealep.garlicbackend.permiso;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Requests y responses de perfiles y permisos (nombres propios: "PerfilResponse" ya existe en /auth/yo). */
public final class PerfilDtos {

    private PerfilDtos() {
    }

    public record PermisoResponse(String codigo, String grupo, String descripcion) {
    }

    /** {@code activo} null = activo. */
    public record PerfilAccesoRequest(
            @NotBlank @Size(max = 80) String nombre,
            @Size(max = 250) String descripcion,
            Boolean activo,
            @NotNull Set<String> permisos) {
    }

    /** @param usuarios cuantos usuarios tienen este perfil */
    public record PerfilAccesoResponse(
            UUID id, String nombre, String descripcion, boolean activo, List<String> permisos, int usuarios) {
    }

    /** {@code perfilId} null = sin perfil (acceso completo). */
    public record AsignacionPerfilRequest(UUID perfilId) {
    }

    public record AsignacionPerfilResponse(UUID usuarioId, UUID perfilId) {
    }

    /** Perfil del usuario en la sesion (null = sin perfil: acceso completo). */
    public record PerfilAsignado(UUID id, String nombre) {
    }
}
