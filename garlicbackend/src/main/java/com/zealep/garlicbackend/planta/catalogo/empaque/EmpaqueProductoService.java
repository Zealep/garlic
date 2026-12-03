package com.zealep.garlicbackend.planta.catalogo.empaque;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class EmpaqueProductoService extends AbstractCatalogoService<EmpaqueProducto, EmpaqueProductoRequest, EmpaqueProductoResponse> {

    public EmpaqueProductoService(EmpaqueProductoRepository repository, EmpaqueProductoMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Empaque";
    }
}
