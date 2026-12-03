package com.zealep.garlicbackend.permiso;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.zealep.garlicbackend.support.AbstractIntegrationTest;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * E1: perfiles y permisos (docs/erp/outcomes/E1.md). El administrador es el usuario de prueba por defecto (token
 * simulado con ROLE_ADMIN + header de empresa); el usuario que se restringe entra con un token real (login).
 */
class PermisosIT extends AbstractIntegrationTest {

    private static final String CLAVE = "clave-segura-1";

    @Autowired
    private PasswordEncoder encoder;

    private String empresa;
    private String cultivo;
    private String lote;
    private String condicionPago;
    private String usuarioId;
    private String dni;
    private int orden;

    @BeforeEach
    void preparar() throws Exception {
        empresa = nuevaEmpresa();
        cultivo = cultivoAjo();
        dni = dniAlAzar();
        usuarioId = jdbc.sql("""
                        INSERT INTO usuario (empresa_id, nombres, dni, rol, clave_hash, debe_cambiar_clave)
                        VALUES (:empresa::uuid, 'Operaciones', :dni, 'EVALUADOR', :hash, false) RETURNING id""")
                .param("empresa", empresa).param("dni", dni).param("hash", encoder.encode(CLAVE))
                .query(UUID.class).single().toString();
        lote = loteConCompra();
    }

    @Test
    @DisplayName("O-E1.3 un usuario sin perfil (todos los actuales) ve y hace todo, como antes")
    void sinPerfil_accesoCompleto() throws Exception {
        String token = entrar()
                .andExpect(jsonPath("$.usuario.permisos", containsInAnyOrder(Permiso.TODOS.toArray())))
                .andExpect(jsonPath("$.usuario.perfil").value(nullValue()))
                .andReturn().getResponse().getContentAsString();
        String acceso = JsonPath.read(token, "$.accessToken");

        mvc.perform(conToken(get("/api/v1/lotes/" + lote + "/compra"), acceso))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cargas[0].precioKg").value(2.8))
                .andExpect(jsonPath("$.resumen.saldo").value(37580.0))
                .andExpect(jsonPath("$.pagos", hasSize(1)))
                .andExpect(jsonPath("$.gastos", hasSize(1)));
        mvc.perform(conToken(get("/api/v1/compras/pendientes"), acceso)).andExpect(status().isOk());
        mvc.perform(conToken(put("/api/v1/lotes/" + lote + "/pagos/" + UUID.randomUUID()), acceso)
                        .contentType(MediaType.APPLICATION_JSON).content(pago("100")))
                .andExpect(status().isCreated());
    }

    @Test
    @DisplayName("O-E1.1 un perfil sin precios, pagos ni costos no los recibe del servidor ni puede registrar")
    void perfilRestringido_noVeDatosSensibles() throws Exception {
        String operaciones = crearPerfil("Operaciones", List.of());
        asignar(usuarioId, operaciones).andExpect(status().isOk());

        String r = entrar()
                .andExpect(jsonPath("$.usuario.permisos", empty()))
                .andExpect(jsonPath("$.usuario.perfil.nombre").value("Operaciones"))
                .andReturn().getResponse().getContentAsString();
        String acceso = JsonPath.read(r, "$.accessToken");

        mvc.perform(conToken(get("/api/v1/lotes/" + lote + "/compra"), acceso))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cargas[0].kgNeto").value(14850.0))
                .andExpect(jsonPath("$.cargas[0].precioKg").value(nullValue()))
                .andExpect(jsonPath("$.cargas[0].total").value(nullValue()))
                .andExpect(jsonPath("$.resumen.kgNetos").value(14850.0))
                .andExpect(jsonPath("$.resumen.totalMp").value(nullValue()))
                .andExpect(jsonPath("$.resumen.saldo").value(nullValue()))
                .andExpect(jsonPath("$.resumen.estadoPago").value(nullValue()))
                .andExpect(jsonPath("$.resumen.cuPacking").value(nullValue()))
                .andExpect(jsonPath("$.pagos", empty()))
                .andExpect(jsonPath("$.gastos", empty()));
        mvc.perform(conToken(get("/api/v1/compras/pendientes"), acceso))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.title").value("Sin permiso"));
        mvc.perform(conToken(put("/api/v1/lotes/" + lote + "/pagos/" + UUID.randomUUID()), acceso)
                        .contentType(MediaType.APPLICATION_JSON).content(pago("100")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("O-E1.2 un cambio de perfil aplica en la siguiente request, con el mismo token")
    void cambioDePermisos_aplicaSinVolverAEntrar() throws Exception {
        String perfil = crearPerfil("Operaciones", List.of());
        asignar(usuarioId, perfil).andExpect(status().isOk());
        String acceso = JsonPath.read(entrar().andReturn().getResponse().getContentAsString(), "$.accessToken");
        mvc.perform(conToken(get("/api/v1/lotes/" + lote + "/compra"), acceso))
                .andExpect(jsonPath("$.cargas[0].precioKg").value(nullValue()));

        guardarPerfil(perfil, "Operaciones", List.of(Permiso.PRECIO_VER), true).andExpect(status().isOk());
        mvc.perform(conToken(get("/api/v1/lotes/" + lote + "/compra"), acceso))
                .andExpect(jsonPath("$.cargas[0].precioKg").value(2.8))
                .andExpect(jsonPath("$.resumen.saldo").value(nullValue()));
        mvc.perform(conToken(get("/api/v1/auth/yo"), acceso))
                .andExpect(jsonPath("$.usuario.permisos", containsInAnyOrder(Permiso.PRECIO_VER)));

        // quitarle el perfil = acceso completo otra vez
        mvc.perform(json(put("/api/v1/usuarios/" + usuarioId + "/perfil"), empresa, "{\"perfilId\":null}"))
                .andExpect(status().isOk());
        mvc.perform(conToken(get("/api/v1/lotes/" + lote + "/compra"), acceso))
                .andExpect(jsonPath("$.resumen.saldo").value(37580.0));
    }

    @Test
    void soloElAdministrador_gestionaPerfiles() throws Exception {
        String acceso = JsonPath.read(entrar().andReturn().getResponse().getContentAsString(), "$.accessToken");
        mvc.perform(conToken(get("/api/v1/perfiles"), acceso)).andExpect(status().isForbidden());
        mvc.perform(conToken(put("/api/v1/perfiles/" + UUID.randomUUID()), acceso)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":\"X\",\"permisos\":[]}"))
                .andExpect(status().isForbidden());
        mvc.perform(conToken(put("/api/v1/usuarios/" + usuarioId + "/perfil"), acceso)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"perfilId\":null}"))
                .andExpect(status().isForbidden());
        // el catalogo de permisos lo ve cualquiera
        mvc.perform(conToken(get("/api/v1/permisos"), acceso)).andExpect(status().isOk());
    }

    @Test
    void reglasDeLosPerfiles() throws Exception {
        String id = crearPerfil("Almacén", List.of(Permiso.COSTO_VER));
        // PUT idempotente: 200 al reemplazar
        guardarPerfil(id, "Almacén", List.of(Permiso.COSTO_VER, Permiso.PAGO_VER), true)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.permisos", containsInAnyOrder(Permiso.COSTO_VER, Permiso.PAGO_VER)));
        guardarPerfil(UUID.randomUUID().toString(), "almacén", List.of(), true).andExpect(status().isConflict());
        guardarPerfil(UUID.randomUUID().toString(), "Otro", List.of("no.existe"), true)
                .andExpect(status().isUnprocessableEntity());
        asignar(usuarioId, id).andExpect(status().isOk());
        guardarPerfil(id, "Almacén", List.of(), false).andExpect(status().isConflict());
        mvc.perform(json(get("/api/v1/perfiles/asignaciones"), empresa, ""))
                .andExpect(jsonPath("$[0].usuarioId").value(usuarioId))
                .andExpect(jsonPath("$[0].perfilId").value(id));
        mvc.perform(json(get("/api/v1/perfiles"), empresa, ""))
                .andExpect(jsonPath("$[0].usuarios").value(1));
        // un perfil de otra empresa no existe para esta
        String ajena = nuevaEmpresa();
        mvc.perform(json(put("/api/v1/perfiles/" + id), ajena, perfilJson("Almacén", List.of(), true)))
                .andExpect(status().isNotFound());
    }

    @Test
    void catalogoDePermisos_coincideConElCodigo() throws Exception {
        String r = mvc.perform(json(get("/api/v1/permisos"), empresa, ""))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        List<String> codigos = JsonPath.read(r, "$[*].codigo");
        assertThat(codigos).containsExactlyInAnyOrderElementsOf(Permiso.TODOS);
    }

    // ---------------------------------------------------------------- apoyo

    private ResultActions entrar() throws Exception {
        return mvc.perform(post("/api/v1/auth/login").header(SIN_TOKEN, "1").contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"dni":"%s","clave":"%s","dispositivo":"test"}""".formatted(dni, CLAVE)))
                .andExpect(status().isOk());
    }

    private static MockHttpServletRequestBuilder conToken(MockHttpServletRequestBuilder req, String acceso) {
        return req.header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso);
    }

    private String crearPerfil(String nombre, List<String> permisos) throws Exception {
        String id = UUID.randomUUID().toString();
        guardarPerfil(id, nombre, permisos, true).andExpect(status().isCreated());
        return id;
    }

    private ResultActions guardarPerfil(String id, String nombre, List<String> permisos, boolean activo)
            throws Exception {
        return mvc.perform(json(put("/api/v1/perfiles/" + id), empresa, perfilJson(nombre, permisos, activo)));
    }

    private static String perfilJson(String nombre, List<String> permisos, boolean activo) {
        String lista = String.join(",", permisos.stream().map(p -> "\"" + p + "\"").toList());
        return """
                {"nombre":"%s","activo":%s,"permisos":[%s]}""".formatted(nombre, activo, lista);
    }

    private ResultActions asignar(String usuario, String perfil) throws Exception {
        return mvc.perform(json(put("/api/v1/usuarios/" + usuario + "/perfil"), empresa,
                "{\"perfilId\":\"" + perfil + "\"}"));
    }

    private String pago(String monto) {
        return """
                {"fecha":"2025-10-21","condicionPagoId":"%s","monto":%s,"referencia":"OP-1"}""".formatted(condicionPago, monto);
    }

    /** Lote con una carga (15 000 kg, destare 150, S/ 2.80), un gasto de 200 y un pago de 4 000: saldo 37 580. */
    private String loteConCompra() throws Exception {
        String campania = crearId("/api/v1/catalogos/campanias", """
                {"cultivoId":"%s","codigo":"2025"}""".formatted(cultivo));
        String variedad = catalogo("variedades", "NAPURI", "");
        String tipoCompra = catalogo("tipos-compra", "PRIMERA_5_ARRIBA", "");
        String malla = catalogo("tipos-empaque", "MALLA", ",\"pesoReferencialKg\":40");
        String flete = catalogo("tipos-gasto", "FLETE", "");
        condicionPago = catalogo("condiciones-pago", "CTA_BANCO", "");
        String agricultor = crearId("/api/v1/agricultores", """
                {"tipoDocumento":"DNI","numeroDocumento":"%d","nombres":"Kevin"}"""
                .formatted(ThreadLocalRandom.current().nextInt(10_000_000, 99_999_999)));
        String id = crearId("/api/v1/lotes", """
                {"campaniaId":"%s","variedadId":"%s","agricultorId":"%s","zona":"P1","tipoCompraId":"%s",
                 "latitud":-16.35,"longitud":-72.2}""".formatted(campania, variedad, agricultor, tipoCompra));
        mvc.perform(json(put("/api/v1/lotes/" + id + "/cargas/" + UUID.randomUUID()), empresa, """
                        {"fecha":"2025-10-20","kg":15000,"cantidadEmpaques":375,"tipoEmpaqueId":"%s",
                         "precioKg":2.8,"destareKg":150}""".formatted(malla)))
                .andExpect(status().isCreated());
        mvc.perform(json(put("/api/v1/lotes/" + id + "/gastos/" + UUID.randomUUID()), empresa, """
                        {"tipoGastoId":"%s","fecha":"2025-10-20","monto":200}""".formatted(flete)))
                .andExpect(status().isCreated());
        mvc.perform(json(put("/api/v1/lotes/" + id + "/pagos/" + UUID.randomUUID()), empresa, pago("4000")))
                .andExpect(status().isCreated());
        return id;
    }

    private String catalogo(String recurso, String codigo, String extra) throws Exception {
        return crearId("/api/v1/catalogos/" + recurso, """
                {"cultivoId":"%s","codigo":"%s","nombre":"%s","orden":%d%s}"""
                .formatted(cultivo, codigo, codigo.replace('_', ' '), ++orden, extra));
    }

    private String crearId(String url, String body) throws Exception {
        String res = mvc.perform(json(post(url), empresa, body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(res, "$.id");
    }
}
