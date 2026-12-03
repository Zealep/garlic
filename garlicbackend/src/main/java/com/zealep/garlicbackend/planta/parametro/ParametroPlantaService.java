package com.zealep.garlicbackend.planta.parametro;

import com.zealep.garlicbackend.shared.exception.BusinessException;
import com.zealep.garlicbackend.shared.exception.NotFoundException;
import com.zealep.garlicbackend.shared.seguridad.UsuarioActual;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ParametroPlantaService {

    private static final String SELECT = """
            SELECT c.id, c.nombre,
                   coalesce(p.tolerancia_recepcion_pct, :tr), coalesce(p.tolerancia_cuadre_pct, :tc),
                   coalesce(p.rendimiento_min_pct, :rmin), coalesce(p.rendimiento_max_pct, :rmax)
            FROM cultivo c
            LEFT JOIN parametro_planta p ON p.cultivo_id = c.id AND p.empresa_id = :empresa
            """;

    private final JdbcClient jdbc;
    private final TenantProvider tenant;

    public ParametroPlantaService(JdbcClient jdbc, TenantProvider tenant) {
        this.jdbc = jdbc;
        this.tenant = tenant;
    }

    /** Parametros de todos los cultivos (con los valores por defecto donde no se configuraron). */
    public List<ParametroPlanta.ParametroPlantaResponse> listar() {
        return consulta(SELECT + " ORDER BY c.nombre", null).list();
    }

    public ParametroPlanta.ParametroPlantaResponse de(UUID cultivoId) {
        return consulta(SELECT + " WHERE c.id = :cultivo", cultivoId).optional()
                .orElseThrow(() -> new NotFoundException("Cultivo", cultivoId));
    }

    @Transactional
    public ParametroPlanta.ParametroPlantaResponse guardar(UUID cultivoId, ParametroPlanta.ParametroPlantaRequest r) {
        de(cultivoId);
        if (r.rendimientoMinPct().compareTo(r.rendimientoMaxPct()) > 0) {
            throw new BusinessException("El rendimiento mínimo no puede ser mayor que el máximo");
        }
        jdbc.sql("""
                        INSERT INTO parametro_planta (empresa_id, cultivo_id, tolerancia_recepcion_pct, tolerancia_cuadre_pct,
                            rendimiento_min_pct, rendimiento_max_pct, updated_by)
                        VALUES (:empresa, :cultivo, :tr, :tc, :rmin, :rmax, :usuario)
                        ON CONFLICT (empresa_id, cultivo_id) DO UPDATE SET
                            tolerancia_recepcion_pct = EXCLUDED.tolerancia_recepcion_pct,
                            tolerancia_cuadre_pct = EXCLUDED.tolerancia_cuadre_pct,
                            rendimiento_min_pct = EXCLUDED.rendimiento_min_pct,
                            rendimiento_max_pct = EXCLUDED.rendimiento_max_pct,
                            updated_at = now(), updated_by = EXCLUDED.updated_by""")
                .param("empresa", tenant.currentEmpresaId()).param("cultivo", cultivoId)
                .param("tr", r.toleranciaRecepcionPct()).param("tc", r.toleranciaCuadrePct())
                .param("rmin", r.rendimientoMinPct()).param("rmax", r.rendimientoMaxPct())
                .param("usuario", UsuarioActual.id().orElse(null))
                .update();
        return de(cultivoId);
    }

    private JdbcClient.MappedQuerySpec<ParametroPlanta.ParametroPlantaResponse> consulta(String sql, UUID cultivo) {
        JdbcClient.StatementSpec spec = jdbc.sql(sql);
        if (cultivo != null) {
            spec = spec.param("cultivo", cultivo);
        }
        return spec
                .param("empresa", tenant.currentEmpresaId())
                .param("tr", ParametroPlanta.TOLERANCIA_RECEPCION).param("tc", ParametroPlanta.TOLERANCIA_CUADRE)
                .param("rmin", ParametroPlanta.RENDIMIENTO_MIN).param("rmax", ParametroPlanta.RENDIMIENTO_MAX)
                .query((rs, i) -> new ParametroPlanta.ParametroPlantaResponse(rs.getObject(1, UUID.class), rs.getString(2),
                        rs.getBigDecimal(3), rs.getBigDecimal(4), rs.getBigDecimal(5), rs.getBigDecimal(6)));
    }

    /** Para otros modulos: tolerancia de recepcion del cultivo. */
    public BigDecimal toleranciaRecepcion(UUID cultivoId) {
        return de(cultivoId).toleranciaRecepcionPct();
    }
}
