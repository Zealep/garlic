package com.zealep.garlicbackend.planta.catalogo.calibre;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * Rango de diametro de un calibre. La dimension es libre y opcional (la tabla del cliente usa MEDIO y ENTERO,
 * pendiente de aclarar [P1]); sin maximo = "a mas".
 */
public record RangoCalibre(
        @Size(max = 30) String dimension,
        @NotNull @DecimalMin("0.0") @Digits(integer = 3, fraction = 1) BigDecimal minMm,
        @DecimalMin(value = "0.0", inclusive = false) @Digits(integer = 3, fraction = 1) BigDecimal maxMm) {
}
