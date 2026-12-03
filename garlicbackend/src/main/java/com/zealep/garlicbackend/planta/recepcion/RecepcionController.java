package com.zealep.garlicbackend.planta.recepcion;

import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.EstadoPlanta;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.LotePlanta;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.LotePlantaDetalle;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.RecepcionRequest;
import com.zealep.garlicbackend.planta.recepcion.RecepcionDtos.RecepcionResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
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
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/** Recepcion en planta (E3). Consultar: cualquier usuario; registrar: planta.recepcion.registrar. */
@RestController
@RequestMapping("/api/v1/planta")
@Tag(name = "Planta - Recepcion")
public class RecepcionController {

    private final RecepcionService service;

    public RecepcionController(RecepcionService service) {
        this.service = service;
    }

    @GetMapping("/lotes")
    @Operation(summary = "Lotes de campo activos con cargas y su estado en planta (primero los que faltan recibir)")
    public List<LotePlanta> lotes(@RequestParam(required = false) EstadoPlanta estado,
            @RequestParam(required = false) String q) {
        return service.lotes(estado, q);
    }

    @GetMapping("/lotes/{loteId}")
    @Operation(summary = "Lote en planta: cargas con su recepcion, curados y movimientos de MP (kardex)")
    public LotePlantaDetalle detalle(@PathVariable UUID loteId) {
        return service.detalle(loteId);
    }

    @PreAuthorize("@permisos.tiene('planta.recepcion.registrar')")
    @PutMapping("/recepciones/{id}")
    @Operation(summary = "Recibir una carga en planta o corregir la recepcion (id del cliente: 201 nueva, 200 corregida)")
    public ResponseEntity<RecepcionResponse> guardar(@PathVariable UUID id,
            @Valid @RequestBody RecepcionRequest request) {
        return service.guardar(id, request)
                .respuesta(ServletUriComponentsBuilder.fromCurrentRequest().build().toUri());
    }

    @GetMapping("/recepciones/{id}")
    public RecepcionResponse obtener(@PathVariable UUID id) {
        return service.obtener(id);
    }

    @PreAuthorize("@permisos.tiene('planta.recepcion.registrar')")
    @DeleteMapping("/recepciones/{id}")
    @Operation(summary = "Anular la recepcion (el kardex recibe el movimiento contrario)")
    public ResponseEntity<Void> anular(@PathVariable UUID id) {
        service.anular(id);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("@permisos.tiene('planta.recepcion.registrar')")
    @PostMapping(path = "/recepciones/{id}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Subir o reemplazar la foto del ticket de balanza")
    public RecepcionResponse subirFoto(@PathVariable UUID id, @RequestParam("archivo") MultipartFile archivo) {
        return service.subirFoto(id, archivo);
    }

    @GetMapping("/recepciones/{id}/foto")
    @Operation(summary = "Foto del ticket de balanza")
    public ResponseEntity<Resource> foto(@PathVariable UUID id) {
        RecepcionService.Foto foto = service.foto(id);
        return ResponseEntity.ok().contentType(foto.tipo()).cacheControl(CacheControl.noCache().cachePrivate())
                .body(foto.contenido());
    }
}
