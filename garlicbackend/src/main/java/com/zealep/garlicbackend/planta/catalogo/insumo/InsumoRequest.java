package com.zealep.garlicbackend.planta.catalogo.insumo;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record InsumoRequest(
        @NotBlank @Size(max = 30) String codigo,
        @NotBlank @Size(max = 120) String nombre,
        @PositiveOrZero Short orden,
        @NotBlank @Size(max = 20) String unidad,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal stockMinimo) {
}
