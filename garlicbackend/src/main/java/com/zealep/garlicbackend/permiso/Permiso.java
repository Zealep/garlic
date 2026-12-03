package com.zealep.garlicbackend.permiso;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Permisos del sistema. El codigo es la fuente de verdad (los usa {@code @PreAuthorize("@permisos.tiene('...')")});
 * la tabla {@code permiso} es su copia para la base y las pantallas (la carga una migracion; un test verifica que
 * coincidan). Cada entrega del ERP agrega aqui y en una migracion nueva sus permisos.
 */
public enum Permiso {

    COMPRA_PRECIO_VER(Permiso.PRECIO_VER),
    COMPRA_PAGO_VER(Permiso.PAGO_VER),
    COMPRA_COSTO_VER(Permiso.COSTO_VER),
    COMPRA_REGISTRAR(Permiso.COMPRA_REG),
    PLANTA_CATALOGO_EDITAR(Permiso.PLANTA_CATALOGO),
    PLANTA_RECEPCION_REGISTRAR(Permiso.PLANTA_RECEPCION),
    PLANTA_PARAMETRO_EDITAR(Permiso.PLANTA_PARAMETRO);

    public static final String PRECIO_VER = "compra.precio.ver";
    public static final String PAGO_VER = "compra.pago.ver";
    public static final String COSTO_VER = "compra.costo.ver";
    public static final String COMPRA_REG = "compra.registrar";
    public static final String PLANTA_CATALOGO = "planta.catalogo.editar";
    public static final String PLANTA_RECEPCION = "planta.recepcion.registrar";
    public static final String PLANTA_PARAMETRO = "planta.parametro.editar";

    /** Todos los codigos: lo que tiene un administrador o un usuario sin perfil. */
    public static final Set<String> TODOS =
            Arrays.stream(values()).map(Permiso::codigo).collect(Collectors.toUnmodifiableSet());

    private final String codigo;

    Permiso(String codigo) {
        this.codigo = codigo;
    }

    public String codigo() {
        return codigo;
    }
}
