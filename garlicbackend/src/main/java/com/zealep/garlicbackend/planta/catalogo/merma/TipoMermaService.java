package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class TipoMermaService extends AbstractCatalogoService<TipoMerma, TipoMermaRequest, TipoMermaResponse> {

    public TipoMermaService(TipoMermaRepository repository, TipoMermaMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Tipo de merma";
    }
}
