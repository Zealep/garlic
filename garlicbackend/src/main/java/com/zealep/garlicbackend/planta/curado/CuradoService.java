package com.zealep.garlicbackend.planta.curado;

import com.zealep.garlicbackend.planta.catalogo.planta.PlantaService;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CierreRequest;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CuradoLote;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CuradoLoteRequest;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CuradoRequest;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CuradoResponse;
import com.zealep.garlicbackend.planta.kardex.Kardex;
import com.zealep.garlicbackend.shared.exception.BusinessException;
import com.zealep.garlicbackend.shared.exception.ConflictException;
import com.zealep.garlicbackend.shared.exception.NotFoundException;
import com.zealep.garlicbackend.shared.seguridad.UsuarioActual;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import com.zealep.garlicbackend.shared.web.Creacion;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

/**
 * Curado o secado (E3, docs/erp/outcomes/E3.md). Abierto: se editan lotes y kg de entrada. Al cerrar con el peso de
 * salida, se reparte por kg de entrada (el ultimo lote recibe el redondeo) y cada lote registra en el kardex su
 * perdida por secado. Cerrado no se edita.
 */
@Service
@Transactional(readOnly = true)
public class CuradoService {

    private static final Logger logger = LoggerFactory.getLogger(CuradoService.class);
    private static final ZoneId ZONA = ZoneId.of("America/Lima");
    private static final BigDecimal CIEN = BigDecimal.valueOf(100);

    private final JdbcClient jdbc;
    private final TenantProvider tenant;
    private final Kardex kardex;
    private final PlantaService plantaService;

    public CuradoService(JdbcClient jdbc, TenantProvider tenant, Kardex kardex, PlantaService plantaService) {
        this.jdbc = jdbc;
        this.tenant = tenant;
        this.kardex = kardex;
        this.plantaService = plantaService;
    }

    /** Curados de la empresa; abiertos = true solo los que falta cerrar. Los mas recientes primero. */
    public List<CuradoResponse> listar(Boolean abiertos) {
        String filtro = abiertos == null ? "" : abiertos ? " AND c.kg_salida IS NULL" : " AND c.kg_salida IS NOT NULL";
        List<UUID> ids = jdbc.sql("SELECT c.id FROM curado c WHERE c.empresa_id = :empresa" + filtro
                        + " ORDER BY c.fecha_inicio DESC, c.created_at DESC LIMIT 200")
                .param("empresa", tenant.currentEmpresaId()).query(UUID.class).list();
        return ids.stream().map(this::obtener).toList();
    }

    public CuradoResponse obtener(UUID id) {
        Cabecera c = cabecera(id).orElseThrow(() -> new NotFoundException("Curado", id));
        List<CuradoLote> lotes = jdbc.sql("""
                        SELECT cl.lote_id, l.codigo, pe.nombres, cl.kg_entrada, cl.kg_salida
                        FROM curado_lote cl
                        JOIN lote l ON l.id = cl.lote_id
                        JOIN agricultor a ON a.id = l.agricultor_id
                        JOIN persona pe ON pe.id = a.persona_id
                        WHERE cl.curado_id = :id ORDER BY l.codigo""")
                .param("id", id)
                .query((rs, i) -> {
                    BigDecimal entrada = rs.getBigDecimal(4);
                    BigDecimal salida = rs.getBigDecimal(5);
                    return new CuradoLote(rs.getObject(1, UUID.class), rs.getString(2), rs.getString(3), entrada,
                            salida, salida == null ? null : entrada.subtract(salida));
                })
                .list();
        BigDecimal entrada = lotes.stream().map(CuradoLote::kgEntrada).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal perdida = c.kgSalida() == null ? null : entrada.subtract(c.kgSalida());
        BigDecimal pct = perdida == null || entrada.signum() == 0 ? null
                : perdida.multiply(CIEN).divide(entrada, 2, RoundingMode.HALF_UP);
        return new CuradoResponse(id, c.plantaId(), c.planta(), c.fechaInicio(), c.fechaFin(), c.kgSalida() == null,
                entrada, c.kgSalida(), perdida, pct, c.observacion(), lotes);
    }

    /** Abre un curado o lo corrige mientras siga abierto (PUT upsert con id del cliente). */
    @Transactional
    public Creacion<CuradoResponse> guardar(UUID id, CuradoRequest r) {
        Optional<Cabecera> existente = cabecera(id);
        existente.ifPresent(c -> exigirAbierto(c));
        UUID planta = plantaService.referenciaActiva(r.plantaId()).getId();
        Set<UUID> vistos = new HashSet<>();
        for (CuradoLoteRequest l : r.lotes()) {
            if (!vistos.add(l.loteId())) {
                throw new BusinessException("Un lote aparece dos veces en el curado");
            }
            validarLote(l, id);
        }
        String obs = StringUtils.hasText(r.observacion()) ? r.observacion().trim() : null;
        UUID usuario = UsuarioActual.id().orElse(null);
        if (existente.isPresent()) {
            jdbc.sql("""
                            UPDATE curado SET planta_id = :planta, fecha_inicio = :inicio, observacion = :obs,
                                updated_at = now(), updated_by = :usuario WHERE id = :id""")
                    .param("planta", planta).param("inicio", Date.valueOf(r.fechaInicio())).param("obs", obs)
                    .param("usuario", usuario).param("id", id).update();
            jdbc.sql("DELETE FROM curado_lote WHERE curado_id = :id").param("id", id).update();
        } else {
            jdbc.sql("""
                            INSERT INTO curado (id, empresa_id, planta_id, fecha_inicio, observacion, created_by, updated_by)
                            VALUES (:id, :empresa, :planta, :inicio, :obs, :usuario, :usuario)""")
                    .param("id", id).param("empresa", tenant.currentEmpresaId()).param("planta", planta)
                    .param("inicio", Date.valueOf(r.fechaInicio())).param("obs", obs).param("usuario", usuario)
                    .update();
        }
        for (CuradoLoteRequest l : r.lotes()) {
            jdbc.sql("INSERT INTO curado_lote (curado_id, lote_id, kg_entrada) VALUES (:id, :lote, :kg)")
                    .param("id", id).param("lote", l.loteId())
                    .param("kg", l.kgEntrada().setScale(2, RoundingMode.HALF_UP)).update();
        }
        return new Creacion<>(obtener(id), existente.isEmpty());
    }

    /** Cierra el curado con el peso de salida: reparte la salida y registra la perdida por secado de cada lote. */
    @Transactional
    public CuradoResponse cerrar(UUID id, CierreRequest r) {
        Cabecera c = cabecera(id).orElseThrow(() -> new NotFoundException("Curado", id));
        exigirAbierto(c);
        if (r.fechaFin().isBefore(c.fechaInicio())) {
            throw new BusinessException("La fecha de cierre no puede ser anterior al inicio del curado");
        }
        Map<UUID, BigDecimal> entradas = new LinkedHashMap<>();
        jdbc.sql("SELECT lote_id, kg_entrada FROM curado_lote WHERE curado_id = :id ORDER BY kg_entrada, lote_id")
                .param("id", id)
                .query((rs, i) -> entradas.put(rs.getObject(1, UUID.class), rs.getBigDecimal(2)))
                .list();
        BigDecimal total = entradas.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal salida = r.kgSalida().setScale(2, RoundingMode.HALF_UP);
        if (salida.compareTo(total) > 0) {
            throw new BusinessException("El peso de salida (" + salida + " kg) no puede ser mayor que el de entrada ("
                    + total + " kg)");
        }
        // Reparto proporcional; el ultimo lote absorbe el redondeo para que la suma sea exacta
        List<UUID> lotes = new ArrayList<>(entradas.keySet());
        BigDecimal repartido = BigDecimal.ZERO;
        var instante = r.fechaFin().atStartOfDay(ZONA).toInstant();
        for (int i = 0; i < lotes.size(); i++) {
            UUID lote = lotes.get(i);
            BigDecimal entrada = entradas.get(lote);
            BigDecimal parte = i == lotes.size() - 1 ? salida.subtract(repartido)
                    : salida.multiply(entrada).divide(total, 2, RoundingMode.HALF_UP);
            repartido = repartido.add(parte);
            jdbc.sql("UPDATE curado_lote SET kg_salida = :salida WHERE curado_id = :id AND lote_id = :lote")
                    .param("salida", parte).param("id", id).param("lote", lote).update();
            BigDecimal perdida = entrada.subtract(parte);
            if (perdida.signum() != 0) {
                kardex.mp(lote, instante, Kardex.TipoMovimiento.AJUSTE, perdida.negate(), Kardex.Origen.CURADO, id,
                        "Pérdida por secado");
            }
        }
        jdbc.sql("""
                        UPDATE curado SET fecha_fin = :fin, kg_salida = :salida, updated_at = now(), updated_by = :usuario
                        WHERE id = :id""")
                .param("fin", Date.valueOf(r.fechaFin())).param("salida", salida)
                .param("usuario", UsuarioActual.id().orElse(null)).param("id", id).update();
        logger.info("Curado {} cerrado: {} kg entrada, {} kg salida", id, total, salida);
        return obtener(id);
    }

    /** Elimina un curado abierto (no dejo movimientos en el kardex). */
    @Transactional
    public void eliminar(UUID id) {
        Optional<Cabecera> c = cabecera(id);
        if (c.isEmpty()) {
            return;
        }
        exigirAbierto(c.get());
        jdbc.sql("DELETE FROM curado WHERE id = :id").param("id", id).update();
    }

    // ------------------------------------------------------------------ apoyo

    private record Cabecera(UUID id, UUID plantaId, String planta, LocalDate fechaInicio, LocalDate fechaFin,
            BigDecimal kgSalida, String observacion) {
    }

    private Optional<Cabecera> cabecera(UUID id) {
        return jdbc.sql("""
                        SELECT c.id, c.planta_id, p.nombre, c.fecha_inicio, c.fecha_fin, c.kg_salida, c.observacion
                        FROM curado c JOIN planta p ON p.id = c.planta_id
                        WHERE c.id = :id AND c.empresa_id = :empresa""")
                .param("id", id).param("empresa", tenant.currentEmpresaId())
                .query((rs, i) -> new Cabecera(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                        rs.getString(3), rs.getObject(4, LocalDate.class), rs.getObject(5, LocalDate.class),
                        rs.getBigDecimal(6), rs.getString(7)))
                .optional();
    }

    private static void exigirAbierto(Cabecera c) {
        if (c.kgSalida() != null) {
            throw new ConflictException("El curado ya está cerrado: no se puede modificar");
        }
    }

    /** El lote debe estar activo y tener kg recibidos sin curar (sin contar este mismo curado). */
    private void validarLote(CuradoLoteRequest l, UUID curadoId) {
        record Lote(String codigo, String estado, BigDecimal porCurar) {
        }
        Lote lote = jdbc.sql("""
                        SELECT l.codigo, l.estado,
                               coalesce(lp.kg_neto_recibido, 0) - coalesce((SELECT sum(cl.kg_entrada) FROM curado_lote cl
                                   WHERE cl.lote_id = l.id AND cl.curado_id <> :curado), 0)
                        FROM lote l LEFT JOIN lote_planta lp ON lp.lote_id = l.id
                        WHERE l.id = :lote AND l.empresa_id = :empresa""")
                .param("lote", l.loteId()).param("curado", curadoId).param("empresa", tenant.currentEmpresaId())
                .query((rs, i) -> new Lote(rs.getString(1), rs.getString(2), rs.getBigDecimal(3)))
                .optional()
                .orElseThrow(() -> new BusinessException("El lote " + l.loteId() + " no existe"));
        if (!"ACTIVO".equals(lote.estado())) {
            throw new ConflictException("El lote " + lote.codigo() + " está anulado");
        }
        if (l.kgEntrada().compareTo(lote.porCurar()) > 0) {
            throw new BusinessException("Del lote " + lote.codigo() + " solo quedan " + lote.porCurar()
                    + " kg recibidos sin curar");
        }
    }
}
