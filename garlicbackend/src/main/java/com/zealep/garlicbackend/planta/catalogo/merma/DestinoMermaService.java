package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class DestinoMermaService extends AbstractCatalogoService<DestinoMerma, DestinoMermaRequest, DestinoMermaResponse> {

    public DestinoMermaService(DestinoMermaRepository repository, DestinoMermaMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Destino de merma";
    }
}
