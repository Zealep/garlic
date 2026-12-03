package com.zealep.garlicbackend.planta.catalogo.calibre;

import com.zealep.garlicbackend.catalogo.base.AbstractCatalogoService;
import com.zealep.garlicbackend.shared.exception.BusinessException;
import com.zealep.garlicbackend.shared.tenant.TenantProvider;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class CalibrePlantaService
        extends AbstractCatalogoService<CalibrePlanta, CalibrePlantaRequest, CalibrePlantaResponse> {

    public CalibrePlantaService(CalibrePlantaRepository repository, CalibrePlantaMapper mapper,
            TenantProvider tenantProvider) {
        super(repository, mapper, tenantProvider);
    }

    @Override
    protected String nombreRecurso() {
        return "Calibre de planta";
    }

    /** Un calibre "todos" (CB) no lleva rangos; los demas al menos uno, con maximo mayor al minimo y sin repetir dimension. */
    @Override
    protected void validar(CalibrePlantaRequest request) {
        List<RangoCalibre> rangos = request.rangos() == null ? List.of() : request.rangos();
        if (Boolean.TRUE.equals(request.todos())) {
            if (!rangos.isEmpty()) {
                throw new BusinessException("Un calibre que agrupa todos los calibres no lleva rangos");
            }
            return;
        }
        if (rangos.isEmpty()) {
            throw new BusinessException("Indique al menos un rango en mm");
        }
        Set<String> dimensiones = new HashSet<>();
        for (RangoCalibre r : rangos) {
            if (r.maxMm() != null && r.maxMm().compareTo(r.minMm()) <= 0) {
                throw new BusinessException("El máximo debe ser mayor que el mínimo (" + r.minMm() + " mm)");
            }
            String d = r.dimension() == null ? "" : r.dimension().trim().toUpperCase(Locale.ROOT);
            if (!dimensiones.add(d)) {
                throw new BusinessException("La dimensión " + (d.isEmpty() ? "(sin dimensión)" : d) + " está repetida");
            }
        }
    }
}
