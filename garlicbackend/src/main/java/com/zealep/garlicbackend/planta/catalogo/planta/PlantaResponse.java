package com.zealep.garlicbackend.planta.catalogo.planta;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.time.Instant;
import java.util.UUID;

public record PlantaResponse(
        UUID id,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        boolean propia,
        String ubicacion,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
