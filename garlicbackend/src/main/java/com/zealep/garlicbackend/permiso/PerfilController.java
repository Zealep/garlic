package com.zealep.garlicbackend.permiso;

import com.zealep.garlicbackend.permiso.PerfilDtos.AsignacionPerfilRequest;
import com.zealep.garlicbackend.permiso.PerfilDtos.AsignacionPerfilResponse;
import com.zealep.garlicbackend.permiso.PerfilDtos.PerfilAccesoRequest;
import com.zealep.garlicbackend.permiso.PerfilDtos.PerfilAccesoResponse;
import com.zealep.garlicbackend.permiso.PerfilDtos.PermisoResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/** Perfiles de acceso (E1): solo el administrador los gestiona y asigna. */
@RestController
@RequestMapping("/api/v1")
@Tag(name = "Perfiles y permisos")
public class PerfilController {

    private final PerfilService service;

    public PerfilController(PerfilService service) {
        this.service = service;
    }

    @GetMapping("/permisos")
    @Operation(summary = "Catalogo de permisos del sistema")
    public List<PermisoResponse> permisos() {
        return service.permisos();
    }

    @GetMapping("/perfiles")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Perfiles de la empresa con sus permisos")
    public List<PerfilAccesoResponse> perfiles() {
        return service.listar();
    }

    @PutMapping("/perfiles/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Crear o reemplazar un perfil (nombre, permisos, activo); aplica en la siguiente request")
    public ResponseEntity<PerfilAccesoResponse> guardar(@PathVariable UUID id,
            @Valid @RequestBody PerfilAccesoRequest request) {
        return service.guardar(id, request)
                .respuesta(ServletUriComponentsBuilder.fromCurrentRequest().build().toUri());
    }

    @GetMapping("/perfiles/asignaciones")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Usuarios con perfil asignado (los que no aparecen tienen acceso completo)")
    public List<AsignacionPerfilResponse> asignaciones() {
        return service.asignaciones();
    }

    @PutMapping("/usuarios/{id}/perfil")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Asignar un perfil al usuario (perfilId null = sin perfil: acceso completo)")
    public AsignacionPerfilResponse asignar(@PathVariable UUID id, @RequestBody AsignacionPerfilRequest request) {
        return service.asignar(id, request.perfilId());
    }
}
