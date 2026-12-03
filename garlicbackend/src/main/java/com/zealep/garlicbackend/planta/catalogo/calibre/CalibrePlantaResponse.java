package com.zealep.garlicbackend.planta.catalogo.calibre;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CalibrePlantaResponse(
        UUID id,
        UUID cultivoId,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        boolean todos,
        List<RangoCalibre> rangos,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
