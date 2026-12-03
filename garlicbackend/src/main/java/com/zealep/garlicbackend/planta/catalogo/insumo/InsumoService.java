package com.zealep.garlicbackend.planta.catalogo.insumo;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class InsumoService extends AbstractCatalogoService<Insumo, InsumoRequest, InsumoResponse> {

    public InsumoService(InsumoRepository repository, InsumoMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Insumo";
    }
}
