package com.zealep.garlicbackend.planta.catalogo.planta;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import org.springframework.stereotype.Service;

@Service
public class PlantaService extends AbstractCatalogoService<Planta, PlantaRequest, PlantaResponse> {

    public PlantaService(PlantaRepository repository, PlantaMapper mapper, TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Planta";
    }
}
