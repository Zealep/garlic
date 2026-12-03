package com.zealep.garlicbackend.planta.catalogo.empaque;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record EmpaqueProductoResponse(
        UUID id,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        BigDecimal pesoKg,
        Short unidadesPorPallet,
        boolean llevaEtiqueta,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
