package com.zealep.garlicbackend.planta.curado;

import com.zealep.garlicbackend.planta.curado.CuradoDtos.CierreRequest;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CuradoRequest;
import com.zealep.garlicbackend.planta.curado.CuradoDtos.CuradoResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/** Curado o secado (E3). Consultar: cualquier usuario; registrar: planta.recepcion.registrar. */
@RestController
@RequestMapping("/api/v1/planta/curados")
@Tag(name = "Planta - Curado")
public class CuradoController {

    private final CuradoService service;

    public CuradoController(CuradoService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Curados (abiertos=true: los que falta cerrar), los mas recientes primero")
    public List<CuradoResponse> listar(@RequestParam(required = false) Boolean abiertos) {
        return service.listar(abiertos);
    }

    @GetMapping("/{id}")
    public CuradoResponse obtener(@PathVariable UUID id) {
        return service.obtener(id);
    }

    @PreAuthorize("@permisos.tiene('planta.recepcion.registrar')")
    @PutMapping("/{id}")
    @Operation(summary = "Abrir un curado o corregirlo mientras siga abierto (id del cliente: 201 nuevo, 200 corregido)")
    public ResponseEntity<CuradoResponse> guardar(@PathVariable UUID id, @Valid @RequestBody CuradoRequest request) {
        return service.guardar(id, request)
                .respuesta(ServletUriComponentsBuilder.fromCurrentRequest().build().toUri());
    }

    @PreAuthorize("@permisos.tiene('planta.recepcion.registrar')")
    @PostMapping("/{id}/cierre")
    @Operation(summary = "Cerrar el curado con el peso de salida: calcula y registra la perdida por secado de cada lote")
    public CuradoResponse cerrar(@PathVariable UUID id, @Valid @RequestBody CierreRequest request) {
        return service.cerrar(id, request);
    }

    @PreAuthorize("@permisos.tiene('planta.recepcion.registrar')")
    @DeleteMapping("/{id}")
    @Operation(summary = "Eliminar un curado abierto")
    public ResponseEntity<Void> eliminar(@PathVariable UUID id) {
        service.eliminar(id);
        return ResponseEntity.noContent().build();
    }
}
