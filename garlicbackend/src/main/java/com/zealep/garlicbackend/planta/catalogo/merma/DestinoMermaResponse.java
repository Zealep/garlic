package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.CatalogoResponse;
import java.time.Instant;
import java.util.UUID;

public record DestinoMermaResponse(
        UUID id,
        String codigo,
        String nombre,
        Short orden,
        boolean activo,
        TipoDestinoMerma tipo,
        Instant createdAt,
        Instant updatedAt) implements CatalogoResponse {
}
