package com.zealep.garlicbackend.shared.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.zealep.garlicbackend.support.AbstractIntegrationTest;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * Escribe el contrato OpenAPI en {@code garlicbackend/openapi.json} (versionado). erp-web genera sus tipos desde ese
 * archivo; el CI falla si queda desactualizado ({@code git diff --exit-code}).
 */
class ContratoOpenApiIT extends AbstractIntegrationTest {

    static final Path CONTRATO = Path.of("openapi.json");

    @Test
    @DisplayName("O-E0.4 el contrato OpenAPI se regenera en cada verify")
    void escribeElContrato() throws Exception {
        String crudo = mvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);

        JsonMapper mapper = JsonMapper.builder()
                .enable(SerializationFeature.INDENT_OUTPUT)
                .enable(SerializationFeature.ORDER_MAP_ENTRIES_BY_KEYS)
                .build();
        JsonNode contrato = mapper.readTree(crudo);
        assertThat(contrato.path("paths").has("/api/v1/auth/login")).isTrue();
        assertThat(contrato.path("paths").has("/api/v1/lotes/{loteId}/compra")).isTrue();

        Files.writeString(CONTRATO, mapper.writeValueAsString(contrato).replace("\r\n", "\n") + "\n");
    }
}
