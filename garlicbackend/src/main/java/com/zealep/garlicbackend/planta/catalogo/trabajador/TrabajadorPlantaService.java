package com.zealep.garlicbackend.planta.catalogo.trabajador;

import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import com.zealep.garlicbackend.tercero.persona.PersonaMapper;
import com.zealep.garlicbackend.tercero.persona.PersonaService;
import com.zealep.garlicbackend.tercero.rol.AbstractRolPersonaService;
import org.springframework.stereotype.Service;

@Service
public class TrabajadorPlantaService extends AbstractRolPersonaService<TrabajadorPlanta> {

    public TrabajadorPlantaService(TrabajadorPlantaRepository repository, PersonaService personaService,
            PersonaMapper personaMapper, TenantProvider tenantProvider) {
        super(repository, personaService, personaMapper, tenantProvider);
    }

    @Override
    protected String nombreRol() {
        return "trabajador de planta";
    }

    @Override
    protected TrabajadorPlanta nuevaInstancia() {
        return new TrabajadorPlanta();
    }
}
