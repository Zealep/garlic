package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoController;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Consultar: cualquier usuario. Crear, editar, desactivar y reactivar: permiso planta.catalogo.editar (SecurityConfig). */
@RestController
@RequestMapping("/api/v1/planta/tipos-merma")
@Tag(name = "Planta - Tipos de merma")
public class TipoMermaController extends AbstractCatalogoController<TipoMermaRequest, TipoMermaResponse> {

    public TipoMermaController(TipoMermaService service) {
        super(service);
    }
}
