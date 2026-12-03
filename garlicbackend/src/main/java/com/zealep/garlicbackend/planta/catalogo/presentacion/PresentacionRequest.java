package com.zealep.garlicbackend.planta.catalogo.presentacion;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public record PresentacionRequest(
        @NotNull UUID cultivoId,
        @NotBlank @Size(max = 30) String codigo,
        @NotBlank @Size(max = 120) String nombre,
        @PositiveOrZero Short orden,
        @Positive Short bulbosPorUnidad,
        @DecimalMin(value = "0.0", inclusive = false) @Digits(integer = 5, fraction = 3) BigDecimal pesoUnidadKg) {
}
