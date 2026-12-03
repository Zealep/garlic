package com.zealep.garlicbackend.planta.recepcion;

import com.zealep.garlicbackend.catalogo.tipoempaque.TipoEmpaqueService;
import com.zealep.garlicbackend.planta.catalogo.planta.PlantaService;
import com.zealep.garlicbackend.planta.kardex.Kardex;
import com.zealep.garlicbackend.planta.parametro.ParametroPlantaService;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.CargaPlanta;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.CuradoDelLote;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.EstadoPlanta;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.LotePlanta;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.LotePlantaDetalle;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.RecepcionRequest;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.RecepcionResponse;
import com.zealep.garlicbackend.shared.exception.BusinessException;
import com.zealep.garlicbackend.shared.exception.ConflictException;
import com.zealep.garlicbackend.shared.exception.NotFoundException;
import com.zealep.garlicbackend.shared.seguridad.UsuarioActual;
import com.zealep.garlicbackend.shared.storage.ArchivosSubidos;
import com.zealep.garlicbackend.shared.storage.StorageService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import com.zealep.garlicbackend.shared.web.Creacion;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

/**
 * Recepcion en planta (E3, docs/erp/outcomes/E3.md): una por carga de campo; cada recepcion es un ingreso de MP del
 * lote en el kardex (kg netos). Corregir o anular agrega el movimiento contrario.
 */
@Service
@Transactional(readOnly = true)
public class RecepcionService {

    private static final Logger logger = LoggerFactory.getLogger(RecepcionService.class);
    private static final BigDecimal CIEN = BigDecimal.valueOf(100);

    /** Recepciones con los datos de su carga (si sigue existiendo) para calcular la diferencia. */
    private static final String SELECT_RECEPCION = """
            SELECT r.id, r.lote_id, r.carga_id, r.planta_id, p.nombre AS planta, r.fecha_hora, r.kg_bruto, r.destare_kg,
                   r.cantidad_empaques, r.tipo_empaque_id, te.nombre AS tipo_empaque, r.observacion,
                   r.foto_clave IS NOT NULL AS tiene_foto, r.anulada, g.kg AS kg_campo
            FROM recepcion r
            JOIN planta p ON p.id = r.planta_id
            LEFT JOIN tipo_empaque te ON te.id = r.tipo_empaque_id
            LEFT JOIN carga g ON g.id = r.carga_id
            """;

    private static final String SELECT_LOTE = """
            SELECT lp.lote_id, l.codigo, l.zona, pe.nombres AS agricultor, v.nombre AS variedad,
                   ca.codigo AS campania, ca.cultivo_id, lp.estado, lp.cargas, lp.recibidas,
                   lp.kg_campo, lp.kg_bruto_recibido, lp.kg_neto_recibido,
                   lp.kg_neto_recibido - coalesce((SELECT sum(cl.kg_entrada) FROM curado_lote cl
                                                   WHERE cl.lote_id = lp.lote_id), 0) AS kg_por_curar,
                   lp.stock_kg
            FROM lote_planta lp
            JOIN lote l ON l.id = lp.lote_id
            JOIN campania ca ON ca.id = l.campania_id
            JOIN variedad v ON v.id = l.variedad_id
            JOIN agricultor a ON a.id = l.agricultor_id
            JOIN persona pe ON pe.id = a.persona_id
            WHERE lp.empresa_id = :empresa
            """;

    private final JdbcClient jdbc;
    private final TenantProvider tenant;
    private final Kardex kardex;
    private final PlantaService plantaService;
    private final TipoEmpaqueService tipoEmpaqueService;
    private final ParametroPlantaService parametros;
    private final StorageService storage;

    public RecepcionService(JdbcClient jdbc, TenantProvider tenant, Kardex kardex, PlantaService plantaService,
            TipoEmpaqueService tipoEmpaqueService, ParametroPlantaService parametros, StorageService storage) {
        this.jdbc = jdbc;
        this.tenant = tenant;
        this.kardex = kardex;
        this.plantaService = plantaService;
        this.tipoEmpaqueService = tipoEmpaqueService;
        this.parametros = parametros;
        this.storage = storage;
    }

    // ------------------------------------------------------------------ consultas

    /** Lotes activos con cargas y su estado en planta. Primero los que faltan recibir. */
    public List<LotePlanta> lotes(EstadoPlanta estado, String q) {
        StringBuilder sql = new StringBuilder(SELECT_LOTE);
        var params = new java.util.HashMap<String, Object>();
        params.put("empresa", tenant.currentEmpresaId());
        if (estado != null) {
            sql.append(" AND lp.estado = :estado");
            params.put("estado", estado.name());
        }
        if (StringUtils.hasText(q)) {
            sql.append(" AND (lower(l.codigo) LIKE :q OR lower(l.zona) LIKE :q OR lower(pe.nombres) LIKE :q)");
            params.put("q", "%" + q.trim().toLowerCase(Locale.ROOT) + "%");
        }
        sql.append(" ").append("""
                 ORDER BY CASE lp.estado WHEN 'RECIBIDO_PARCIAL' THEN 0 WHEN 'POR_RECIBIR' THEN 1
                                         WHEN 'EN_CURADO' THEN 2 ELSE 3 END, l.codigo DESC
                 LIMIT 300""");
        return jdbc.sql(sql.toString()).params(params).query(RecepcionService::lotePlanta).list();
    }

    public LotePlantaDetalle detalle(UUID loteId) {
        LotePlanta lote = lotePlanta(loteId)
                .orElseThrow(() -> new NotFoundException("El lote no existe, está anulado o no tiene cargas"));
        BigDecimal tolerancia = parametros.toleranciaRecepcion(lote.cultivoId());
        Map<UUID, RecepcionResponse> recepciones = jdbc.sql(SELECT_RECEPCION
                        + " WHERE r.empresa_id = :empresa AND r.lote_id = :lote AND NOT r.anulada")
                .param("empresa", tenant.currentEmpresaId()).param("lote", loteId)
                .query((rs, i) -> recepcion(rs, tolerancia)).list()
                .stream().collect(Collectors.toMap(RecepcionResponse::cargaId, Function.identity()));
        List<CargaPlanta> cargas = jdbc.sql("""
                        SELECT g.id, g.fecha, g.placa, g.kg, g.destare_kg, g.cantidad_empaques, g.tipo_empaque_id, te.nombre
                        FROM carga g LEFT JOIN tipo_empaque te ON te.id = g.tipo_empaque_id
                        WHERE g.empresa_id = :empresa AND g.lote_id = :lote ORDER BY g.fecha, g.created_at""")
                .param("empresa", tenant.currentEmpresaId()).param("lote", loteId)
                .query((rs, i) -> new CargaPlanta(rs.getObject(1, UUID.class), rs.getObject(2, java.time.LocalDate.class),
                        rs.getString(3), rs.getBigDecimal(4), rs.getBigDecimal(5), rs.getInt(6),
                        rs.getObject(7, UUID.class), rs.getString(8), recepciones.remove(rs.getObject(1, UUID.class))))
                .list();
        List<CuradoDelLote> curados = jdbc.sql("""
                        SELECT c.id, c.fecha_inicio, c.fecha_fin, cl.kg_entrada, cl.kg_salida
                        FROM curado_lote cl JOIN curado c ON c.id = cl.curado_id
                        WHERE c.empresa_id = :empresa AND cl.lote_id = :lote ORDER BY c.fecha_inicio, c.created_at""")
                .param("empresa", tenant.currentEmpresaId()).param("lote", loteId)
                .query((rs, i) -> {
                    BigDecimal entrada = rs.getBigDecimal(4);
                    BigDecimal salida = rs.getBigDecimal(5);
                    return new CuradoDelLote(rs.getObject(1, UUID.class), rs.getObject(2, java.time.LocalDate.class),
                            rs.getObject(3, java.time.LocalDate.class), entrada, salida,
                            salida == null ? null : entrada.subtract(salida));
                })
                .list();
        // Lo que queda en el mapa son recepciones de cargas eliminadas despues en la app
        return new LotePlantaDetalle(lote, tolerancia, cargas, List.copyOf(recepciones.values()), curados,
                kardex.deLote(loteId));
    }

    // ------------------------------------------------------------------ registro

    /** PUT upsert con id del cliente: 201 la primera vez, 200 al corregir. */
    @Transactional
    public Creacion<RecepcionResponse> guardar(UUID id, RecepcionRequest r) {
        UUID empresa = tenant.currentEmpresaId();
        CargaCampo carga = jdbc.sql("""
                        SELECT g.id, g.lote_id, g.kg, g.destare_kg, l.estado, l.codigo, ca.cultivo_id
                        FROM carga g JOIN lote l ON l.id = g.lote_id JOIN campania ca ON ca.id = l.campania_id
                        WHERE g.id = :carga AND g.empresa_id = :empresa""")
                .param("carga", r.cargaId()).param("empresa", empresa)
                .query((rs, i) -> new CargaCampo(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                        rs.getBigDecimal(3), rs.getBigDecimal(4), rs.getString(5), rs.getString(6),
                        rs.getObject(7, UUID.class)))
                .optional()
                .orElseThrow(() -> new BusinessException("La carga " + r.cargaId() + " no existe"));
        if (!"ACTIVO".equals(carga.estadoLote())) {
            throw new ConflictException("El lote " + carga.codigoLote() + " está anulado: no se puede recibir");
        }
        UUID planta = plantaService.referenciaActiva(r.plantaId()).getId();
        UUID tipoEmpaque = r.tipoEmpaqueId() == null ? null : tipoEmpaqueService.referenciaActiva(r.tipoEmpaqueId()).getId();
        BigDecimal bruto = kg(r.kgBruto());
        BigDecimal destare = kg(r.destareKg() == null ? carga.destareKg() : r.destareKg());
        if (destare.compareTo(bruto) >= 0) {
            throw new BusinessException("El destare debe ser menor que el peso de ingreso");
        }
        BigDecimal neto = bruto.subtract(destare);

        Optional<Existente> existente = existente(id);
        if (existente.isPresent()) {
            Existente e = existente.get();
            if (e.anulada()) {
                throw new ConflictException("La recepción está anulada; registre una nueva");
            }
            if (!e.cargaId().equals(r.cargaId())) {
                throw new BusinessException("No se puede cambiar la carga de una recepción; anúlela y registre otra");
            }
            exigirSinCurados(carga.loteId(), "corregir");
            jdbc.sql("""
                            UPDATE recepcion SET planta_id = :planta, fecha_hora = :fecha, kg_bruto = :bruto,
                                destare_kg = :destare, cantidad_empaques = :empaques, tipo_empaque_id = :tipoEmpaque,
                                observacion = :obs, updated_at = now(), updated_by = :usuario
                            WHERE id = :id""")
                    .params(campos(r, planta, tipoEmpaque, bruto, destare)).param("id", id).update();
            BigDecimal diferencia = neto.subtract(e.kgNeto());
            if (diferencia.signum() != 0) {
                kardex.mp(carga.loteId(), r.fechaHora(), Kardex.TipoMovimiento.AJUSTE, diferencia,
                        Kardex.Origen.RECEPCION, id, "Corrección de la recepción");
            }
            return Creacion.existente(obtener(id));
        }

        Long vigentes = jdbc.sql("SELECT count(*) FROM recepcion WHERE carga_id = :carga AND NOT anulada")
                .param("carga", r.cargaId()).query(Long.class).single();
        if (vigentes > 0) {
            throw new ConflictException("La carga ya fue recibida en planta");
        }
        jdbc.sql("""
                        INSERT INTO recepcion (id, empresa_id, lote_id, carga_id, planta_id, fecha_hora, kg_bruto, destare_kg,
                            cantidad_empaques, tipo_empaque_id, observacion, created_by, updated_by)
                        VALUES (:id, :empresa, :lote, :carga, :planta, :fecha, :bruto, :destare, :empaques, :tipoEmpaque,
                            :obs, :usuario, :usuario)""")
                .params(campos(r, planta, tipoEmpaque, bruto, destare))
                .param("id", id).param("empresa", empresa).param("lote", carga.loteId()).param("carga", carga.id())
                .update();
        kardex.mp(carga.loteId(), r.fechaHora(), Kardex.TipoMovimiento.INGRESO, neto, Kardex.Origen.RECEPCION, id,
                "Recepción en planta");
        logger.info("Recepcion {} de la carga {} (lote {}): {} kg netos", id, carga.id(), carga.codigoLote(), neto);
        return Creacion.nuevo(obtener(id));
    }

    /** Anula la recepcion (el kardex recibe el movimiento contrario). Idempotente. */
    @Transactional
    public void anular(UUID id) {
        Existente e = existente(id).orElseThrow(() -> new NotFoundException("Recepción", id));
        if (e.anulada()) {
            return;
        }
        exigirLoteActivo(e.loteId());
        exigirSinCurados(e.loteId(), "anular");
        jdbc.sql("UPDATE recepcion SET anulada = true, updated_at = now(), updated_by = :usuario WHERE id = :id")
                .param("usuario", UsuarioActual.id().orElse(null)).param("id", id).update();
        kardex.mp(e.loteId(), Instant.now(), Kardex.TipoMovimiento.AJUSTE, e.kgNeto().negate(),
                Kardex.Origen.RECEPCION, id, "Recepción anulada");
        logger.info("Recepcion {} anulada", id);
    }

    public RecepcionResponse obtener(UUID id) {
        UUID lote = existente(id).map(Existente::loteId).orElseThrow(() -> new NotFoundException("Recepción", id));
        BigDecimal tolerancia = parametros.toleranciaRecepcion(cultivoDe(lote));
        return jdbc.sql(SELECT_RECEPCION + " WHERE r.empresa_id = :empresa AND r.id = :id")
                .param("empresa", tenant.currentEmpresaId()).param("id", id)
                .query((rs, i) -> recepcion(rs, tolerancia))
                .single();
    }

    // ------------------------------------------------------------------ foto del ticket de balanza

    @Transactional
    public RecepcionResponse subirFoto(UUID id, MultipartFile archivo) {
        Existente e = existente(id).orElseThrow(() -> new NotFoundException("Recepción", id));
        if (e.anulada()) {
            throw new ConflictException("La recepción está anulada");
        }
        String extension = ArchivosSubidos.extensionImagen(archivo);
        String clave;
        try (InputStream contenido = archivo.getInputStream()) {
            clave = storage.guardar(tenant.currentEmpresaId() + "/recepciones/" + id, extension, contenido);
        } catch (IOException ex) {
            throw new UncheckedIOException("No se pudo leer el archivo subido", ex);
        }
        ArchivosSubidos.alTerminar(TransactionSynchronization.STATUS_ROLLED_BACK, () -> storage.eliminar(clave));
        String anterior = e.fotoClave();
        jdbc.sql("UPDATE recepcion SET foto_clave = :clave, updated_at = now() WHERE id = :id")
                .param("clave", clave).param("id", id).update();
        if (anterior != null) {
            ArchivosSubidos.alTerminar(TransactionSynchronization.STATUS_COMMITTED, () -> storage.eliminar(anterior));
        }
        return obtener(id);
    }

    public Foto foto(UUID id) {
        String clave = existente(id).map(Existente::fotoClave)
                .orElseThrow(() -> new NotFoundException("Recepción", id));
        if (clave == null) {
            throw new NotFoundException("La recepción no tiene foto");
        }
        MediaType tipo = MediaTypeFactory.getMediaType(clave).orElse(MediaType.APPLICATION_OCTET_STREAM);
        return new Foto(storage.cargar(clave), tipo);
    }

    public record Foto(Resource contenido, MediaType tipo) {
    }

    // ------------------------------------------------------------------ apoyo

    private record CargaCampo(UUID id, UUID loteId, BigDecimal kg, BigDecimal destareKg, String estadoLote,
            String codigoLote, UUID cultivoId) {
    }

    private record Existente(UUID id, UUID loteId, UUID cargaId, BigDecimal kgNeto, boolean anulada, String fotoClave) {
    }

    private Optional<Existente> existente(UUID id) {
        return jdbc.sql("""
                        SELECT id, lote_id, carga_id, kg_bruto - destare_kg, anulada, foto_clave FROM recepcion
                        WHERE id = :id AND empresa_id = :empresa""")
                .param("id", id).param("empresa", tenant.currentEmpresaId())
                .query((rs, i) -> new Existente(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class),
                        rs.getObject(3, UUID.class), rs.getBigDecimal(4), rs.getBoolean(5), rs.getString(6)))
                .optional();
    }

    private Optional<LotePlanta> lotePlanta(UUID loteId) {
        return jdbc.sql(SELECT_LOTE + " AND lp.lote_id = :lote")
                .param("empresa", tenant.currentEmpresaId()).param("lote", loteId)
                .query(RecepcionService::lotePlanta).optional();
    }

    private UUID cultivoDe(UUID loteId) {
        return jdbc.sql("SELECT ca.cultivo_id FROM lote l JOIN campania ca ON ca.id = l.campania_id WHERE l.id = :lote")
                .param("lote", loteId).query(UUID.class).single();
    }

    private void exigirLoteActivo(UUID loteId) {
        String estado = jdbc.sql("SELECT estado FROM lote WHERE id = :lote").param("lote", loteId)
                .query(String.class).single();
        if (!"ACTIVO".equals(estado)) {
            throw new ConflictException("El lote está anulado");
        }
    }

    /** Los kg ya curados no se pueden mover: corregir o anular solo antes del primer curado del lote. */
    private void exigirSinCurados(UUID loteId, String accion) {
        Long curados = jdbc.sql("SELECT count(*) FROM curado_lote WHERE lote_id = :lote")
                .param("lote", loteId).query(Long.class).single();
        if (curados > 0) {
            throw new ConflictException("No se puede " + accion + " la recepción: el lote ya tiene curados");
        }
    }

    private static Map<String, Object> campos(RecepcionRequest r, UUID planta, UUID tipoEmpaque, BigDecimal bruto,
            BigDecimal destare) {
        var m = new java.util.HashMap<String, Object>();
        m.put("planta", planta);
        m.put("fecha", Timestamp.from(r.fechaHora()));
        m.put("bruto", bruto);
        m.put("destare", destare);
        m.put("empaques", r.cantidadEmpaques() == null ? 0 : r.cantidadEmpaques());
        m.put("tipoEmpaque", tipoEmpaque);
        m.put("obs", StringUtils.hasText(r.observacion()) ? r.observacion().trim() : null);
        m.put("usuario", UsuarioActual.id().orElse(null));
        return m;
    }

    private static BigDecimal kg(BigDecimal valor) {
        return valor.setScale(2, RoundingMode.HALF_UP);
    }

    private static RecepcionResponse recepcion(ResultSet rs, BigDecimal tolerancia) throws SQLException {
        BigDecimal bruto = rs.getBigDecimal("kg_bruto");
        BigDecimal destare = rs.getBigDecimal("destare_kg");
        BigDecimal campo = rs.getBigDecimal("kg_campo");
        BigDecimal diferencia = campo == null ? null : bruto.subtract(campo);
        BigDecimal pct = campo == null ? null
                : diferencia.multiply(CIEN).divide(campo, 2, RoundingMode.HALF_UP);
        return new RecepcionResponse(rs.getObject("id", UUID.class), rs.getObject("lote_id", UUID.class),
                rs.getObject("carga_id", UUID.class), rs.getObject("planta_id", UUID.class), rs.getString("planta"),
                rs.getTimestamp("fecha_hora").toInstant(), bruto, destare, bruto.subtract(destare),
                rs.getInt("cantidad_empaques"), rs.getObject("tipo_empaque_id", UUID.class),
                rs.getString("tipo_empaque"), rs.getString("observacion"), rs.getBoolean("tiene_foto"),
                rs.getBoolean("anulada"), campo, diferencia, pct,
                pct != null && pct.abs().compareTo(tolerancia) > 0);
    }

    private static LotePlanta lotePlanta(ResultSet rs, int fila) throws SQLException {
        return new LotePlanta(rs.getObject("lote_id", UUID.class), rs.getString("codigo"), rs.getString("zona"),
                rs.getString("agricultor"), rs.getString("variedad"), rs.getString("campania"),
                rs.getObject("cultivo_id", UUID.class), EstadoPlanta.valueOf(rs.getString("estado")),
                rs.getInt("cargas"), rs.getInt("recibidas"), rs.getBigDecimal("kg_campo"),
                rs.getBigDecimal("kg_bruto_recibido"), rs.getBigDecimal("kg_neto_recibido"),
                rs.getBigDecimal("kg_por_curar"), rs.getBigDecimal("stock_kg"));
    }
}
