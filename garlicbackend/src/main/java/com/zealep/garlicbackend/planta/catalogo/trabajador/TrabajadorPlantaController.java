package com.zealep.garlicbackend.planta.catalogo.trabajador;

import com.zealep.garlicbackend.tercero.rol.AbstractRolPersonaController;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Consultar: cualquier usuario. Registrar, editar, desactivar y reactivar: permiso planta.catalogo.editar. */
@RestController
@RequestMapping("/api/v1/planta/trabajadores")
@Tag(name = "Planta - Trabajadores")
public class TrabajadorPlantaController extends AbstractRolPersonaController {

    public TrabajadorPlantaController(TrabajadorPlantaService service) {
        super(service);
    }
}
