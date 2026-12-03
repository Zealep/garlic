package com.zealep.garlicbackend.planta.recepcion;

import com.zealep.garlicbackend.planta.kardex.Kardex;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** DTOs de la recepcion en planta (E3). Sin precios: lo de planta lo ve cualquier usuario. */
public final class RecepcionDtos {

    private RecepcionDtos() {
    }

    /** Estado del lote de campo en planta (vista lote_planta). */
    public enum EstadoPlanta { POR_RECIBIR, RECIBIDO_PARCIAL, RECIBIDO, EN_CURADO }

    public record RecepcionRequest(
            @NotNull UUID cargaId,
            @NotNull UUID plantaId,
            @NotNull Instant fechaHora,
            @NotNull(message = "Indique el peso de ingreso")
            @DecimalMin(value = "0.0", inclusive = false, message = "Indique el peso de ingreso")
            @Digits(integer = 10, fraction = 2) BigDecimal kgBruto,
            @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal destareKg,
            @PositiveOrZero Integer cantidadEmpaques,
            UUID tipoEmpaqueId,
            @Size(max = 1000) String observacion) {
    }

    public record RecepcionResponse(
            UUID id,
            UUID loteId,
            UUID cargaId,
            UUID plantaId,
            String planta,
            Instant fechaHora,
            BigDecimal kgBruto,
            BigDecimal destareKg,
            BigDecimal kgNeto,
            int cantidadEmpaques,
            UUID tipoEmpaqueId,
            String tipoEmpaque,
            String observacion,
            boolean tieneFoto,
            boolean anulada,
            /** Kg brutos de la carga en campo (null si la carga se elimino en la app). */
            BigDecimal kgCampo,
            /** Bruto en planta - bruto en campo. */
            BigDecimal diferenciaKg,
            BigDecimal diferenciaPct,
            boolean fueraDeTolerancia) {
    }

    /** Una carga de campo y su recepcion en planta (si ya llego). */
    public record CargaPlanta(
            UUID cargaId,
            LocalDate fecha,
            String placa,
            BigDecimal kg,
            BigDecimal destareKg,
            int cantidadEmpaques,
            UUID tipoEmpaqueId,
            String tipoEmpaque,
            RecepcionResponse recepcion) {
    }

    public record LotePlanta(
            UUID loteId,
            String codigo,
            String zona,
            String agricultor,
            String variedad,
            String campania,
            UUID cultivoId,
            EstadoPlanta estado,
            int cargas,
            int recibidas,
            BigDecimal kgCampo,
            BigDecimal kgBrutoRecibido,
            BigDecimal kgNetoRecibido,
            /** Kg recibidos que aun no entraron a un curado. */
            BigDecimal kgPorCurar,
            BigDecimal stockKg) {
    }

    public record CuradoDelLote(
            UUID curadoId,
            LocalDate fechaInicio,
            LocalDate fechaFin,
            BigDecimal kgEntrada,
            BigDecimal kgSalida,
            BigDecimal perdidaKg) {
    }

    public record LotePlantaDetalle(
            LotePlanta lote,
            BigDecimal toleranciaRecepcionPct,
            List<CargaPlanta> cargas,
            /** Recepciones cuya carga se elimino despues en la app de compras. */
            List<RecepcionResponse> sinCarga,
            List<CuradoDelLote> curados,
            List<Kardex.MovimientoKardex> movimientos) {
    }
}
