package com.zealep.garlicbackend.planta;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.zealep.garlicbackend.support.AbstractIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;

/** E2: catalogos de planta (docs/erp/outcomes/E2.md). */
class CatalogosPlantaIT extends AbstractIntegrationTest {

    private static final String BASE = "/api/v1/planta/";
    private static final String CLAVE = "clave-segura-1";

    @Autowired
    private PasswordEncoder encoder;

    private String empresa;
    private String cultivo;

    @BeforeEach
    void preparar() {
        empresa = nuevaEmpresa();
        cultivo = cultivoAjo();
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
        "plantas|{\"codigo\":\"tercero\",\"nombre\":\"Planta Ica\",\"propia\":false,\"ubicacion\":\"Ica\"}|propia|false",
        "categorias|{\"cultivoId\":\"@C\",\"codigo\":\"CAT_1\",\"nombre\":\"CAT 1\"}|exportable|true",
        "presentaciones|{\"cultivoId\":\"@C\",\"codigo\":\"BOLSA\",\"nombre\":\"Bolsa 5 lb\",\"pesoUnidadKg\":2.268}|pesoUnidadKg|2.268",
        "empaques|{\"codigo\":\"CAJA_10\",\"nombre\":\"Caja 10 kg\",\"pesoKg\":10,\"unidadesPorPallet\":130,\"llevaEtiqueta\":true}|unidadesPorPallet|130",
        "tipos-merma|{\"cultivoId\":\"@C\",\"codigo\":\"DESCARTE\",\"nombre\":\"Descarte\",\"reprocesable\":true}|reprocesable|true",
        "destinos-merma|{\"codigo\":\"LOCAL\",\"nombre\":\"Mercado local\",\"tipo\":\"VENTA\"}|tipo|VENTA",
        "insumos|{\"codigo\":\"ZUNCHO\",\"nombre\":\"Zuncho\",\"unidad\":\"ROLLO\",\"stockMinimo\":5}|stockMinimo|5.0"
    })
    @DisplayName("CRUD de cada catalogo: crear, listar activos, editar, desactivar y reactivar")
    void crudDeCadaCatalogo(String recurso, String cuerpo, String campo, String valor) throws Exception {
        String body = cuerpo.replace("@C", cultivo);
        String res = mvc.perform(json(post(BASE + recurso), empresa, body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.activo").value(true))
                .andExpect(jsonPath("$." + campo).value(convertir(valor)))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(res, "$.id");
        String codigo = JsonPath.read(res, "$.codigo");

        mvc.perform(get(BASE + recurso + "?activo=true").header("X-Empresa-Id", empresa))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].id", hasItem(id)));

        mvc.perform(json(put(BASE + recurso + "/" + id), empresa, body.replaceFirst("\"nombre\":\"[^\"]*\"", "\"nombre\":\"Editado\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Editado"))
                .andExpect(jsonPath("$.codigo").value(codigo));

        mvc.perform(delete(BASE + recurso + "/" + id).header("X-Empresa-Id", empresa)).andExpect(status().isNoContent());
        mvc.perform(get(BASE + recurso + "?activo=true").header("X-Empresa-Id", empresa))
                .andExpect(jsonPath("$.content[*].id", not(hasItem(id))));
        mvc.perform(patch(BASE + recurso + "/" + id + "/activar").header("X-Empresa-Id", empresa))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo").value(true));

        // Codigo repetido en la empresa: 409
        mvc.perform(json(post(BASE + recurso), empresa, body)).andExpect(status().isConflict());
    }

    @Test
    @DisplayName("Calibres: rangos en mm por dimension; CB agrupa todos y no lleva rangos")
    void calibresConRangos() throws Exception {
        String res = mvc.perform(json(post(BASE + "calibres"), empresa, """
                        {"cultivoId":"%s","codigo":"C7","nombre":"C7","rangos":[
                          {"dimension":"medio","minMm":65},{"dimension":"ENTERO","minMm":70}]}""".formatted(cultivo)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.todos").value(false))
                .andExpect(jsonPath("$.rangos[0].dimension").value("MEDIO"))
                .andExpect(jsonPath("$.rangos[0].maxMm").doesNotExist())
                .andExpect(jsonPath("$.rangos[1].minMm").value(70.0))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(res, "$.id");

        // Editar reemplaza la lista completa
        mvc.perform(json(put(BASE + "calibres/" + id), empresa, """
                        {"cultivoId":"%s","codigo":"C7","nombre":"C7","rangos":[{"minMm":65,"maxMm":75}]}"""
                        .formatted(cultivo)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rangos.length()").value(1))
                .andExpect(jsonPath("$.rangos[0].maxMm").value(75.0));

        mvc.perform(json(post(BASE + "calibres"), empresa, """
                        {"cultivoId":"%s","codigo":"CB","nombre":"Todos","todos":true}""".formatted(cultivo)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.todos").value(true))
                .andExpect(jsonPath("$.rangos.length()").value(0));
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', value = {
        "sin rangos|\"rangos\":[]",
        "maximo menor al minimo|\"rangos\":[{\"minMm\":60,\"maxMm\":55}]",
        "dimension repetida|\"rangos\":[{\"dimension\":\"MEDIO\",\"minMm\":45},{\"dimension\":\"medio\",\"minMm\":50}]",
        "CB con rangos|\"todos\":true,\"rangos\":[{\"minMm\":45}]"
    })
    @DisplayName("Calibres: reglas de los rangos (422)")
    void calibresInvalidos(String caso, String extra) throws Exception {
        mvc.perform(json(post(BASE + "calibres"), empresa, """
                        {"cultivoId":"%s","codigo":"CX","nombre":"CX",%s}""".formatted(cultivo, extra)))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    @DisplayName("Validaciones: empaque sin peso y destino sin tipo (400)")
    void validaciones() throws Exception {
        mvc.perform(json(post(BASE + "empaques"), empresa, "{\"codigo\":\"X\",\"nombre\":\"X\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(json(post(BASE + "destinos-merma"), empresa, "{\"codigo\":\"X\",\"nombre\":\"X\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Trabajadores de planta: se registran como persona (documento y nombres)")
    void trabajadores() throws Exception {
        String dni = dniAlAzar();
        mvc.perform(json(post(BASE + "trabajadores"), empresa, """
                        {"tipoDocumento":"DNI","numeroDocumento":"%s","nombres":"Rosa Quispe"}""".formatted(dni)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.persona.nombres").exists());
        mvc.perform(get(BASE + "trabajadores?q=" + dni).header("X-Empresa-Id", empresa))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1));
    }

    @Test
    @DisplayName("O-E2.2 sin planta.catalogo.editar se consulta pero no se edita (403); con el permiso, si")
    void permisoParaEditar() throws Exception {
        String dni = dniAlAzar();
        String usuario = jdbc.sql("""
                        INSERT INTO usuario (empresa_id, nombres, dni, rol, clave_hash, debe_cambiar_clave)
                        VALUES (:empresa::uuid, 'Planta', :dni, 'EVALUADOR', :hash, false) RETURNING id""")
                .param("empresa", empresa).param("dni", dni).param("hash", encoder.encode(CLAVE))
                .query(UUID.class).single().toString();
        String perfil = UUID.randomUUID().toString();
        mvc.perform(json(put("/api/v1/perfiles/" + perfil), empresa,
                "{\"nombre\":\"Solo consulta\",\"activo\":true,\"permisos\":[]}")).andExpect(status().isCreated());
        mvc.perform(json(put("/api/v1/usuarios/" + usuario + "/perfil"), empresa,
                "{\"perfilId\":\"" + perfil + "\"}")).andExpect(status().isOk());

        String acceso = JsonPath.read(mvc.perform(post("/api/v1/auth/login").header(SIN_TOKEN, "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"dni\":\"%s\",\"clave\":\"%s\",\"dispositivo\":\"test\"}".formatted(dni, CLAVE)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(), "$.accessToken");
        String nueva = "{\"cultivoId\":\"%s\",\"codigo\":\"MALLITA_6\",\"nombre\":\"Mallita 6 bulbos\",\"bulbosPorUnidad\":6}"
                .formatted(cultivo);

        mvc.perform(get(BASE + "presentaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso))
                .andExpect(status().isOk());
        mvc.perform(post(BASE + "presentaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso)
                        .contentType(MediaType.APPLICATION_JSON).content(nueva))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.title").value("Sin permiso"));

        mvc.perform(json(put("/api/v1/perfiles/" + perfil), empresa,
                "{\"nombre\":\"Solo consulta\",\"activo\":true,\"permisos\":[\"planta.catalogo.editar\"]}"))
                .andExpect(status().isOk());
        mvc.perform(post(BASE + "presentaciones").header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso)
                        .contentType(MediaType.APPLICATION_JSON).content(nueva))
                .andExpect(status().isCreated());
        mvc.perform(get(BASE + "presentaciones?activo=true").header(HttpHeaders.AUTHORIZATION, "Bearer " + acceso))
                .andExpect(jsonPath("$.content[*].codigo", hasItem("MALLITA_6")));
    }

    private static Object convertir(String valor) {
        if ("true".equals(valor) || "false".equals(valor)) {
            return Boolean.valueOf(valor);
        }
        try {
            return valor.contains(".") ? (Object) Double.valueOf(valor) : (Object) Integer.valueOf(valor);
        } catch (NumberFormatException e) {
            return valor;
        }
    }
}
