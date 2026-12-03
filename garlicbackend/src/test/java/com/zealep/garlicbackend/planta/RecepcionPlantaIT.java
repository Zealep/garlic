package com.zealep.garlicbackend.planta;

import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.zealep.garlicbackend.shared.tenant.TenantContext;
import com.zealep.garlicbackend.support.AbstractIntegrationTest;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;

/** E3: recepcion en planta, curado y kardex (docs/erp/outcomes/E3.md). */
class RecepcionPlantaIT extends AbstractIntegrationTest {

    private static final byte[] FOTO = {(byte) 0x89, 'P', 'N', 'G', 1, 2, 3};

    @Autowired
    private PasswordEncoder encoder;

    private String empresa;
    private String cultivo;
    private String campania;
    private String variedad;
    private String tipoCompra;
    private String planta;
    private int orden;

    @BeforeEach
    void preparar() throws Exception {
        empresa = nuevaEmpresa();
        cultivo = cultivoAjo();
        campania = crearId("/api/v1/catalogos/campanias", """
                {"cultivoId":"%s","codigo":"2025"}""".formatted(cultivo));
        variedad = catalogo("variedades", "NAPURI");
        tipoCompra = catalogo("tipos-compra", "PRIMERA");
        planta = crearId("/api/v1/planta/plantas", "{\"codigo\":\"PROPIA\",\"nombre\":\"Planta propia\"}");
    }

    @Test
    @DisplayName("O-E3.1 recibir una de dos cargas deja el lote recibido parcial, con la diferencia de esa carga")
    void recibirUnaDeDosCargas() throws Exception {
        String lote = lote();
        String carga1 = carga(lote, "15000", "150");
        String carga2 = carga(lote, "8000", "80");
        estado(lote).andExpect(jsonPath("$.lote.estado").value("POR_RECIBIR"));

        String recepcion = UUID.randomUUID().toString();
        recibir(recepcion, carga1, "14700", null).andExpect(status().isCreated())
                .andExpect(jsonPath("$.kgNeto").value(14550.0))
                .andExpect(jsonPath("$.diferenciaKg").value(-300.0))
                .andExpect(jsonPath("$.diferenciaPct").value(-2.0))
                .andExpect(jsonPath("$.fueraDeTolerancia").value(false));
        estado(lote)
                .andExpect(jsonPath("$.lote.estado").value("RECIBIDO_PARCIAL"))
                .andExpect(jsonPath("$.lote.recibidas").value(1))
                .andExpect(jsonPath("$.lote.stockKg").value(14550.0))
                .andExpect(jsonPath("$.cargas[0].recepcion.id").value(recepcion))
                .andExpect(jsonPath("$.cargas[1].recepcion").doesNotExist())
                .andExpect(jsonPath("$.movimientos[0].tipoMovimiento").value("INGRESO"))
                .andExpect(jsonPath("$.movimientos[0].kg").value(14550.0));

        // Corregir: -2.33 % supera la tolerancia de 2 %; el kardex recibe el ajuste
        recibir(recepcion, carga1, "14650", null).andExpect(status().isOk())
                .andExpect(jsonPath("$.diferenciaPct").value(-2.33))
                .andExpect(jsonPath("$.fueraDeTolerancia").value(true));
        estado(lote)
                .andExpect(jsonPath("$.lote.stockKg").value(14500.0))
                .andExpect(jsonPath("$.movimientos[1].tipoMovimiento").value("AJUSTE"))
                .andExpect(jsonPath("$.movimientos[1].kg").value(-50.0));

        // La misma carga no se recibe dos veces
        recibir(UUID.randomUUID().toString(), carga1, "14000", null).andExpect(status().isConflict());

        recibir(UUID.randomUUID().toString(), carga2, "8000", "80").andExpect(status().isCreated());
        estado(lote).andExpect(jsonPath("$.lote.estado").value("RECIBIDO"))
                .andExpect(jsonPath("$.lote.kgNetoRecibido").value(22420.0));

        mvc.perform(get("/api/v1/planta/lotes?estado=RECIBIDO").header(TenantContext.HEADER, empresa))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].loteId").value(lote));
    }

    @Test
    @DisplayName("O-E3.2 una recepcion sin peso de ingreso se rechaza (400) y no crea nada")
    void sinPeso() throws Exception {
        String lote = lote();
        String carga = carga(lote, "5000", "0");
        recibir(UUID.randomUUID().toString(), carga, null, null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors[0].message").value("Indique el peso de ingreso"));
        recibir(UUID.randomUUID().toString(), carga, "0", null).andExpect(status().isBadRequest());
        estado(lote).andExpect(jsonPath("$.lote.estado").value("POR_RECIBIR"))
                .andExpect(jsonPath("$.movimientos.length()").value(0));
    }

    @Test
    @DisplayName("O-E3.3 un lote anulado no se recibe (409)")
    void loteAnulado() throws Exception {
        String lote = lote();
        String carga = carga(lote, "5000", "0");
        mvc.perform(post("/api/v1/lotes/" + lote + "/anular").header(TenantContext.HEADER, empresa))
                .andExpect(status().isOk());
        recibir(UUID.randomUUID().toString(), carga, "5000", null).andExpect(status().isConflict());
    }

    @Test
    @DisplayName("O-E3.4 el curado reparte la salida, descuenta la perdida por secado y luego no se edita")
    void curado() throws Exception {
        String loteA = lote();
        String loteB = lote();
        String recepcionA = UUID.randomUUID().toString();
        String cargaA = carga(loteA, "6000", "0");
        recibir(recepcionA, cargaA, "6000", "0").andExpect(status().isCreated());
        recibir(UUID.randomUUID().toString(), carga(loteB, "4000", "0"), "4000", "0").andExpect(status().isCreated());

        String curado = UUID.randomUUID().toString();
        guardarCurado(curado, loteA, "6000", loteB, "4000").andExpect(status().isCreated())
                .andExpect(jsonPath("$.abierto").value(true))
                .andExpect(jsonPath("$.kgEntrada").value(10000.0));
        estado(loteA).andExpect(jsonPath("$.lote.estado").value("EN_CURADO"))
                .andExpect(jsonPath("$.lote.kgPorCurar").value(0.0));
        mvc.perform(get("/api/v1/planta/curados?abiertos=true").header(TenantContext.HEADER, empresa))
                .andExpect(jsonPath("$[0].id").value(curado));

        // Con curados, la recepcion ya no se corrige ni se anula
        recibir(recepcionA, cargaA, "5900", "0").andExpect(status().isConflict());
        mvc.perform(delete("/api/v1/planta/recepciones/" + recepcionA).header(TenantContext.HEADER, empresa))
                .andExpect(status().isConflict());

        cerrar(curado, "11000").andExpect(status().isUnprocessableContent());
        cerrar(curado, "9500").andExpect(status().isOk())
                .andExpect(jsonPath("$.abierto").value(false))
                .andExpect(jsonPath("$.perdidaKg").value(500.0))
                .andExpect(jsonPath("$.perdidaPct").value(5.0))
                .andExpect(jsonPath("$.lotes[*].perdidaKg", containsInAnyOrder(300.0, 200.0)));

        estado(loteA).andExpect(jsonPath("$.lote.estado").value("RECIBIDO"))
                .andExpect(jsonPath("$.lote.stockKg").value(5700.0))
                .andExpect(jsonPath("$.curados[0].perdidaKg").value(300.0))
                .andExpect(jsonPath("$.movimientos[1].origen").value("CURADO"))
                .andExpect(jsonPath("$.movimientos[1].kg").value(-300.0));
        estado(loteB).andExpect(jsonPath("$.lote.stockKg").value(3800.0));

        // Lo curado no se vuelve a curar; el curado cerrado no se edita ni se cierra otra vez
        guardarCurado(UUID.randomUUID().toString(), loteA, "1", null, null).andExpect(status().isUnprocessableContent());
        guardarCurado(curado, loteA, "6000", loteB, "4000").andExpect(status().isConflict());
        cerrar(curado, "9000").andExpect(status().isConflict());
        mvc.perform(delete("/api/v1/planta/recepciones/" + recepcionA).header(TenantContext.HEADER, empresa))
                .andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Anular una recepcion devuelve sus kg en el kardex; la foto del ticket se sube y se descarga")
    void anularYFoto() throws Exception {
        String lote = lote();
        String recepcion = UUID.randomUUID().toString();
        String carga = carga(lote, "5000", "50");
        recibir(recepcion, carga, "5010", null).andExpect(status().isCreated())
                .andExpect(jsonPath("$.destareKg").value(50.0))
                .andExpect(jsonPath("$.tieneFoto").value(false));

        mvc.perform(multipart("/api/v1/planta/recepciones/" + recepcion + "/foto")
                        .file(new MockMultipartFile("archivo", "ticket.png", "image/png", FOTO))
                        .header(TenantContext.HEADER, empresa))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tieneFoto").value(true));
        mvc.perform(get("/api/v1/planta/recepciones/" + recepcion + "/foto").header(TenantContext.HEADER, empresa))
                .andExpect(status().isOk())
                .andExpect(content().bytes(FOTO));

        mvc.perform(delete("/api/v1/planta/recepciones/" + recepcion).header(TenantContext.HEADER, empresa))
                .andExpect(status().isNoContent());
        estado(lote).andExpect(jsonPath("$.lote.estado").value("POR_RECIBIR"))
                .andExpect(jsonPath("$.lote.stockKg").value(0.0))
                .andExpect(jsonPath("$.movimientos[1].kg").value(-4960.0));
        // La carga se puede volver a recibir
        recibir(UUID.randomUUID().toString(), carga, "5000", null).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("Parametros de planta: por defecto 2 %; el cambio aplica a la diferencia de la recepcion")
    void parametros() throws Exception {
        mvc.perform(get("/api/v1/planta/parametros").header(TenantContext.HEADER, empresa))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.cultivoId == '%s')].toleranciaRecepcionPct".formatted(cultivo))
                        .value(2.0));
        mvc.perform(json(put("/api/v1/planta/parametros/" + cultivo), empresa, """
                        {"toleranciaRecepcionPct":5,"toleranciaCuadrePct":2,"rendimientoMinPct":80,"rendimientoMaxPct":70}"""))
                .andExpect(status().isUnprocessableContent());
        mvc.perform(json(put("/api/v1/planta/parametros/" + cultivo), empresa, """
                        {"toleranciaRecepcionPct":5,"toleranciaCuadrePct":2,"rendimientoMinPct":70,"rendimientoMaxPct":80}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.toleranciaRecepcionPct").value(5.0));
        String lote = lote();
        recibir(UUID.randomUUID().toString(), carga(lote, "10000", "0"), "9700", null)
                .andExpect(jsonPath("$.diferenciaPct").value(-3.0))
                .andExpect(jsonPath("$.fueraDeTolerancia").value(false));
    }

    @Test
    @DisplayName("Sin planta.recepcion.registrar se consulta pero no se recibe (403)")
    void permiso() throws Exception {
        String lote = lote();
        String carga = carga(lote, "5000", "0");
        String dni = dniAlAzar();
        String usuario = jdbc.sql("""
                        INSERT INTO usuario (empresa_id, nombres, dni, rol, clave_hash, debe_cambiar_clave)
                        VALUES (:empresa::uuid, 'Consulta', :dni, 'EVALUADOR', :hash, false) RETURNING id""")
                .param("empresa", empresa).param("dni", dni).param("hash", encoder.encode("clave-segura-1"))
                .query(UUID.class).single().toString();
        String perfil = UUID.randomUUID().toString();
        mvc.perform(json(put("/api/v1/perfiles/" + perfil), empresa,
                "{\"nombre\":\"Consulta\",\"activo\":true,\"permisos\":[]}")).andExpect(status().isCreated());
        mvc.perform(json(put("/api/v1/usuarios/" + usuario + "/perfil"), empresa,
                "{\"perfilId\":\"" + perfil + "\"}")).andExpect(status().isOk());
        String acceso = JsonPath.read(mvc.perform(post("/api/v1/auth/login").header(SIN_TOKEN, "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dni\":\"%s\",\"clave\":\"clave-segura-1\",\"dispositivo\":\"test\"}".formatted(dni)))
                .andReturn().getResponse().getContentAsString(), "$.accessToken");

        mvc.perform(get("/api/v1/planta/lotes/" + lote).header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso))
                .andExpect(status().isOk());
        mvc.perform(put("/api/v1/planta/recepciones/" + UUID.randomUUID())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso)
                        .contentType(MediaType.APPLICATION_JSON).content(cuerpoRecepcion(carga, "5000", null)))
                .andExpect(status().isForbidden());
    }

    // ------------------------------------------------------------------ apoyo

    private ResultActions recibir(String id, String carga, String kgBruto, String destare) throws Exception {
        return mvc.perform(json(put("/api/v1/planta/recepciones/" + id), empresa, cuerpoRecepcion(carga, kgBruto, destare)));
    }

    private String cuerpoRecepcion(String carga, String kgBruto, String destare) {
        return """
                {%s"plantaId":"%s","fechaHora":"2025-10-21T08:30:00Z","kgBruto":%s,%s"cantidadEmpaques":10}"""
                .formatted(carga == null ? "" : "\"cargaId\":\"" + carga + "\",", planta, kgBruto,
                        destare == null ? "" : "\"destareKg\":" + destare + ",");
    }

    private ResultActions guardarCurado(String id, String loteA, String kgA, String loteB, String kgB) throws Exception {
        String lotes = "{\"loteId\":\"%s\",\"kgEntrada\":%s}".formatted(loteA, kgA)
                + (loteB == null ? "" : ",{\"loteId\":\"%s\",\"kgEntrada\":%s}".formatted(loteB, kgB));
        return mvc.perform(json(put("/api/v1/planta/curados/" + id), empresa, """
                {"plantaId":"%s","fechaInicio":"2025-10-21","lotes":[%s]}""".formatted(planta, lotes)));
    }

    private ResultActions cerrar(String curado, String kgSalida) throws Exception {
        return mvc.perform(json(post("/api/v1/planta/curados/" + curado + "/cierre"), empresa, """
                {"fechaFin":"2025-10-22","kgSalida":%s}""".formatted(kgSalida)));
    }

    private ResultActions estado(String lote) throws Exception {
        return mvc.perform(get("/api/v1/planta/lotes/" + lote).header(TenantContext.HEADER, empresa))
                .andExpect(status().isOk());
    }

    private String lote() throws Exception {
        String agricultor = crearId("/api/v1/agricultores", """
                {"tipoDocumento":"DNI","numeroDocumento":"%d","nombres":"Kevin"}"""
                .formatted(ThreadLocalRandom.current().nextInt(10_000_000, 99_999_999)));
        return crearId("/api/v1/lotes", """
                {"campaniaId":"%s","variedadId":"%s","agricultorId":"%s","zona":"Z%d","tipoCompraId":"%s",
                 "latitud":-16.35,"longitud":-72.2}"""
                .formatted(campania, variedad, agricultor, ThreadLocalRandom.current().nextInt(1_000_000), tipoCompra));
    }

    private String carga(String lote, String kg, String destare) throws Exception {
        String id = UUID.randomUUID().toString();
        mvc.perform(json(put("/api/v1/lotes/" + lote + "/cargas/" + id), empresa, """
                        {"fecha":"2025-10-20","kg":%s,"cantidadEmpaques":100,"precioKg":2.8,"destareKg":%s}"""
                        .formatted(kg, destare)))
                .andExpect(status().isCreated());
        return id;
    }

    private String catalogo(String recurso, String codigo) throws Exception {
        return crearId("/api/v1/catalogos/" + recurso, """
                {"cultivoId":"%s","codigo":"%s","nombre":"%s","orden":%d}"""
                .formatted(cultivo, codigo, codigo, ++orden));
    }

    private String crearId(String url, String body) throws Exception {
        String res = mvc.perform(json(post(url), empresa, body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(res, "$.id");
    }
}
