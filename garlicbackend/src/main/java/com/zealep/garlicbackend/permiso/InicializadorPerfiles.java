package com.zealep.garlicbackend.permiso;

import com.zealep.garlicbackend.shared.instalacion.Instalacion;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Crea los perfiles semilla de la empresa de la instalacion si aun no tiene ninguno (no asigna a nadie). */
@Component
public class InicializadorPerfiles implements ApplicationRunner {

    private static final Logger logger = LoggerFactory.getLogger(InicializadorPerfiles.class);

    private final Instalacion instalacion;
    private final PerfilService perfiles;

    public InicializadorPerfiles(Instalacion instalacion, PerfilService perfiles) {
        this.instalacion = instalacion;
        this.perfiles = perfiles;
    }

    @Override
    public void run(ApplicationArguments args) {
        instalacion.empresa().ifPresent(e -> {
            int creados = perfiles.sembrar(e.id());
            if (creados > 0) {
                logger.info("Perfiles semilla creados: {}", creados);
            }
        });
    }
}
