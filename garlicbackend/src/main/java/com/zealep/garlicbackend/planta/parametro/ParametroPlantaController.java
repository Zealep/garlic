package com.zealep.garlicbackend.planta.parametro;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/planta/parametros")
@Tag(name = "Planta - Parametros")
public class ParametroPlantaController {

    private final ParametroPlantaService service;

    public ParametroPlantaController(ParametroPlantaService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Parametros de planta de cada cultivo (valores por defecto si no se configuraron)")
    public List<ParametroPlanta.ParametroPlantaResponse> listar() {
        return service.listar();
    }

    @PreAuthorize("@permisos.tiene('planta.parametro.editar')")
    @PutMapping("/{cultivoId}")
    @Operation(summary = "Guardar los parametros de planta de un cultivo")
    public ParametroPlanta.ParametroPlantaResponse guardar(@PathVariable UUID cultivoId,
            @Valid @RequestBody ParametroPlanta.ParametroPlantaRequest request) {
        return service.guardar(cultivoId, request);
    }
}
