package com.zealep.garlicbackend.planta.catalogo.insumo;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record InsumoResponse(
        UUID id,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        String unidad,
        BigDecimal stockMinimo,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
