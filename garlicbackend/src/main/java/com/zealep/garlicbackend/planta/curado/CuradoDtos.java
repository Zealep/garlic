package com.zealep.garlicbackend.planta.curado;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Curado o secado (E3): uno o varios lotes de campo; al cerrar, la salida se reparte por kg de entrada. */
public final class CuradoDtos {

    private CuradoDtos() {
    }

    public record CuradoLoteRequest(
            @NotNull UUID loteId,
            @NotNull @DecimalMin(value = "0.0", inclusive = false, message = "Indique los kg que entran")
            @Digits(integer = 10, fraction = 2) BigDecimal kgEntrada) {
    }

    public record CuradoRequest(
            @NotNull UUID plantaId,
            @NotNull LocalDate fechaInicio,
            @NotEmpty(message = "Agregue al menos un lote") @Size(max = 50) @Valid List<CuradoLoteRequest> lotes,
            @Size(max = 1000) String observacion) {
    }

    public record CierreRequest(
            @NotNull LocalDate fechaFin,
            @NotNull(message = "Indique el peso de salida") @PositiveOrZero @Digits(integer = 10, fraction = 2)
            BigDecimal kgSalida) {
    }

    public record CuradoLote(
            UUID loteId,
            String codigo,
            String agricultor,
            BigDecimal kgEntrada,
            BigDecimal kgSalida,
            BigDecimal perdidaKg) {
    }

    public record CuradoResponse(
            UUID id,
            UUID plantaId,
            String planta,
            LocalDate fechaInicio,
            LocalDate fechaFin,
            boolean abierto,
            BigDecimal kgEntrada,
            BigDecimal kgSalida,
            BigDecimal perdidaKg,
            BigDecimal perdidaPct,
            String observacion,
            List<CuradoLote> lotes) {
    }
}
