package com.zealep.garlicbackend.planta.catalogo.presentacion;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class PresentacionService extends AbstractCatalogoService<Presentacion, PresentacionRequest, PresentacionResponse> {

    public PresentacionService(PresentacionRepository repository, PresentacionMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Presentacion";
    }
}
