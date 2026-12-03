package com.zealep.garlicbackend.planta.catalogo.categoria;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.time.Instant;
import java.util.UUID;

public record CategoriaProductoResponse(
        UUID id,
        UUID cultivoId,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        boolean exportable,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
