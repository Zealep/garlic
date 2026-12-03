package com.zealep.garlicbackend.planta.catalogo.empaque;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoController;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Consultar: cualquier usuario. Crear, editar, desactivar y reactivar: permiso planta.catalogo.editar (SecurityConfig). */
@RestController
@RequestMapping("/api/v1/planta/empaques")
@Tag(name = "Planta - Empaques")
public class EmpaqueProductoController extends AbstractCatalogoController<EmpaqueProductoRequest, EmpaqueProductoResponse> {

    public EmpaqueProductoController(EmpaqueProductoService service) {
        super(service);
    }
}
