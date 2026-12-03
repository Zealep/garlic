package com.zealep.garlicbackend.planta.parametro;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

/** Parametros de planta de un cultivo (§2.8). Sin fila en la base = valores por defecto. */
public final class ParametroPlanta {

    public static final BigDecimal TOLERANCIA_RECEPCION = new BigDecimal("2.00");
    public static final BigDecimal TOLERANCIA_CUADRE = new BigDecimal("2.00");
    public static final BigDecimal RENDIMIENTO_MIN = new BigDecimal("70.00");
    public static final BigDecimal RENDIMIENTO_MAX = new BigDecimal("80.00");

    private ParametroPlanta() {
    }

    public record ParametroPlantaResponse(
            UUID cultivoId,
            String cultivo,
            BigDecimal toleranciaRecepcionPct,
            BigDecimal toleranciaCuadrePct,
            BigDecimal rendimientoMinPct,
            BigDecimal rendimientoMaxPct) {
    }

    public record ParametroPlantaRequest(
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal toleranciaRecepcionPct,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal toleranciaCuadrePct,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal rendimientoMinPct,
            @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer = 3, fraction = 2) BigDecimal rendimientoMaxPct) {
    }
}
