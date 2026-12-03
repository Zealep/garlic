package com.zealep.garlicbackend.compra;

import com.zealep.garlicbackend.compra.dto.CargaResponse;
import com.zealep.garlicbackend.compra.dto.ComprobanteResponse;
import com.zealep.garlicbackend.compra.dto.CompraLoteResponse;
import com.zealep.garlicbackend.compra.dto.ResumenCompra;
import com.zealep.garlicbackend.permiso.Permiso;
import java.util.List;
import java.util.Set;

/**
 * Omite de la compra lo que el perfil no puede ver (E1, O-E1.1): los datos sensibles no salen del servidor.
 * Kg, empaques, destare y kg netos se ven siempre.
 */
final class VisibilidadCompra {

    private VisibilidadCompra() {
    }

    static CompraLoteResponse filtrar(CompraLoteResponse r, Set<String> permisos) {
        boolean precio = permisos.contains(Permiso.PRECIO_VER);
        boolean pago = permisos.contains(Permiso.PAGO_VER);
        boolean costo = permisos.contains(Permiso.COSTO_VER);
        if (precio && pago && costo) {
            return r;
        }
        List<CargaResponse> cargas = precio ? r.cargas() : r.cargas().stream().map(VisibilidadCompra::sinPrecio).toList();
        List<ComprobanteResponse> comprobantes = r.comprobantes().stream()
                .filter(c -> switch (c.entidad()) {
                    case CARGA -> true;
                    case GASTO -> costo;
                    case PAGO -> pago;
                })
                .toList();
        ResumenCompra s = r.resumen();
        ResumenCompra resumen = s == null ? null : new ResumenCompra(
                s.nroCargas(), s.cantidadEmpaques(), s.kgCargados(), s.destareKg(), s.kgNetos(),
                precio ? s.totalMp() : null,
                pago ? s.totalPagado() : null,
                pago ? s.saldo() : null,
                pago ? s.estadoPago() : null,
                costo ? s.gastosVinculados() : null,
                costo ? s.costoPacking() : null,
                precio ? s.cuMp() : null,
                costo ? s.cuGastos() : null,
                costo ? s.cuPacking() : null);
        return new CompraLoteResponse(r.loteId(), precio ? r.fijacion() : null, cargas,
                costo ? r.gastos() : List.of(), pago ? r.pagos() : List.of(), comprobantes, resumen);
    }

    private static CargaResponse sinPrecio(CargaResponse c) {
        return new CargaResponse(c.id(), c.loteId(), c.fecha(), c.placa(), c.kg(), c.cantidadEmpaques(),
                c.tipoEmpaqueId(), c.tipoEmpaque(), null, c.destareKg(), c.kgNeto(), null, null, null,
                c.observacion(), c.updatedAt());
    }
}
