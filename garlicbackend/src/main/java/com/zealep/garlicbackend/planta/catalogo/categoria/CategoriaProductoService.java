package com.zealep.garlicbackend.planta.catalogo.categoria;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class CategoriaProductoService extends AbstractCatalogoService<CategoriaProducto, CategoriaProductoRequest, CategoriaProductoResponse> {

    public CategoriaProductoService(CategoriaProductoRepository repository, CategoriaProductoMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Categoria";
    }
}
