package com.zealep.garlicbackend.planta.kardex;

import com.zealep.garlicbackend.shared.seguridad.UsuarioActual;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Kardex unico (§2.6): {@code movimiento_inventario}, inmutable (un trigger impide UPDATE y DELETE). Ingresos con kg
 * positivos, consumos/salidas con kg negativos; el stock es la suma. En E3 solo materia prima (MP) por lote, en kg:
 * la valorizacion llega con E8 (preguntas P4 y P6).
 */
@Component
public class Kardex {

    public enum TipoItem { MP, PROCESO, PT, INSUMO }

    public enum TipoMovimiento { INGRESO, CONSUMO, AJUSTE, SALIDA }

    public enum Origen { RECEPCION, CURADO }

    public record MovimientoKardex(
            UUID id,
            Instant fecha,
            TipoItem tipoItem,
            TipoMovimiento tipoMovimiento,
            BigDecimal kg,
            Origen origen,
            UUID origenId,
            String motivo,
            Instant registrado) {
    }

    private final JdbcClient jdbc;
    private final TenantProvider tenant;

    public Kardex(JdbcClient jdbc, TenantProvider tenant) {
        this.jdbc = jdbc;
        this.tenant = tenant;
    }

    /** Registra un movimiento de MP de un lote. kg con signo: + entra, - sale. */
    public void mp(UUID loteId, Instant fecha, TipoMovimiento tipo, BigDecimal kg, Origen origen, UUID origenId,
            String motivo) {
        jdbc.sql("""
                        INSERT INTO movimiento_inventario (empresa_id, fecha, tipo_item, lote_id, tipo_movimiento, kg,
                            origen, origen_id, motivo, usuario_id)
                        VALUES (:empresa, :fecha, 'MP', :lote, :tipo, :kg, :origen, :origenId, :motivo, :usuario)""")
                .param("empresa", tenant.currentEmpresaId())
                .param("fecha", java.sql.Timestamp.from(fecha))
                .param("lote", loteId)
                .param("tipo", tipo.name())
                .param("kg", kg)
                .param("origen", origen.name())
                .param("origenId", origenId)
                .param("motivo", motivo)
                .param("usuario", UsuarioActual.id().orElse(null))
                .update();
    }

    /** Movimientos de MP de un lote, en orden. */
    public List<MovimientoKardex> deLote(UUID loteId) {
        return jdbc.sql("""
                        SELECT id, fecha, tipo_item, tipo_movimiento, kg, origen, origen_id, motivo, created_at
                        FROM movimiento_inventario
                        WHERE empresa_id = :empresa AND lote_id = :lote AND tipo_item = 'MP'
                        ORDER BY fecha, created_at""")
                .param("empresa", tenant.currentEmpresaId()).param("lote", loteId)
                .query((rs, i) -> new MovimientoKardex(rs.getObject(1, UUID.class), rs.getTimestamp(2).toInstant(),
                        TipoItem.valueOf(rs.getString(3)), TipoMovimiento.valueOf(rs.getString(4)),
                        rs.getBigDecimal(5), Origen.valueOf(rs.getString(6)), rs.getObject(7, UUID.class),
                        rs.getString(8), rs.getTimestamp(9).toInstant()))
                .list();
    }
}
