package com.zealep.garlicbackend.planta.catalogo.presentacion;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record PresentacionResponse(
        UUID id,
        UUID cultivoId,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        Short bulbosPorUnidad,
        BigDecimal pesoUnidadKg,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
