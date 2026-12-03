package com.zealep.garlicbackend.planta;

import static org.assertj.core.api.Assertions.assertThat;

import com.zealep.garlicbackend.support.AbstractIntegrationTest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;

/** O-E2.1: la semilla real de produccion (db/inicial/R__instalacion.sql) deja la planta configurada, sin duplicar. */
class SemillaPlantaIT extends AbstractIntegrationTest {

    @Autowired
    private JdbcTemplate plantilla;

    @Test
    @DisplayName("O-E2.1 la semilla de produccion carga los catalogos de planta del cliente y es idempotente")
    void semillaDeProduccion() throws IOException {
        String ruc = "2" + ThreadLocalRandom.current().nextLong(1_000_000_000L, 9_999_999_999L);
        String script = new ClassPathResource("db/inicial/R__instalacion.sql").getContentAsString(StandardCharsets.UTF_8)
                .replace("${empresa_ruc}", ruc)
                .replace("${empresa_razon_social}", "SEMILLA SAC")
                .replace("${campania}", "2026")
                .replace("${admin_nombre}", "Admin")
                .replace("${admin_dni}", dniAlAzar())
                .replace("${admin_email}", "");
        plantilla.execute(script);
        Map<String, Long> primera = conteos(ruc);
        plantilla.execute(script);
        assertThat(conteos(ruc)).isEqualTo(primera);

        assertThat(primera).containsEntry("planta", 1L).containsEntry("categoria_producto", 3L)
                .containsEntry("presentacion", 6L).containsEntry("calibre_planta", 4L)
                .containsEntry("calibre_planta_rango", 6L).containsEntry("empaque_producto", 4L)
                .containsEntry("tipo_merma", 4L).containsEntry("destino_merma", 4L).containsEntry("insumo", 9L);

        String emp = "(SELECT id FROM empresa WHERE ruc = '" + ruc + "')";
        assertThat(plantilla.queryForList("SELECT codigo FROM categoria_producto WHERE exportable AND empresa_id = "
                + emp + " ORDER BY orden", String.class)).containsExactly("CAT_1", "CAT_B");
        assertThat(plantilla.queryForList("SELECT nombre || ':' || unidades_por_pallet FROM empaque_producto"
                + " WHERE empresa_id = " + emp + " ORDER BY orden", String.class))
                .containsExactly("CAJA 10 KG:130", "CAJA 13.60 KG:90", "SACO DE MALLA 20 KG:60", "SACO DE MALLA 25 KG:48");
        assertThat(plantilla.queryForList("""
                SELECT c.codigo || ' ' || r.dimension || ' ' || r.min_mm || '-' || coalesce(r.max_mm::text, '+')
                FROM calibre_planta c JOIN calibre_planta_rango r ON r.calibre_planta_id = c.id
                WHERE c.empresa_id = %s ORDER BY c.orden, r.orden""".formatted(emp), String.class))
                .containsExactly("C5 MEDIO 45.0-55.0", "C5 ENTERO 50.0-59.0", "C6 MEDIO 55.0-65.0",
                        "C6 ENTERO 60.0-69.0", "C7 MEDIO 65.0-+", "C7 ENTERO 70.0-+");
        assertThat(plantilla.queryForObject("SELECT todos FROM calibre_planta WHERE codigo = 'CB' AND empresa_id = "
                + emp, Boolean.class)).isTrue();
    }

    private Map<String, Long> conteos(String ruc) {
        String emp = "(SELECT id FROM empresa WHERE ruc = '" + ruc + "')";
        Map<String, Long> r = new java.util.TreeMap<>();
        for (String t : List.of("planta", "categoria_producto", "presentacion", "calibre_planta", "empaque_producto",
                "tipo_merma", "destino_merma", "insumo")) {
            r.put(t, plantilla.queryForObject("SELECT count(*) FROM " + t + " WHERE empresa_id = " + emp, Long.class));
        }
        r.put("calibre_planta_rango", plantilla.queryForObject("SELECT count(*) FROM calibre_planta_rango r "
                + "JOIN calibre_planta c ON c.id = r.calibre_planta_id WHERE c.empresa_id = " + emp, Long.class));
        return r;
    }
}
