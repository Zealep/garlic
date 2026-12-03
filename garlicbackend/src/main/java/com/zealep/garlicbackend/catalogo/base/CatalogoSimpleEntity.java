package com.zealep.garlicbackend.catalogo.base;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import java.util.Locale;

/**
 * Estructura comun de catalogos de la empresa que no dependen del cultivo (ERP: plantas, empaques, insumos...):
 * codigo, nombre y orden.
 */
@MappedSuperclass
public abstract class CatalogoSimpleEntity extends CatalogoEntity {

    @Column(name = "codigo", nullable = false, length = 30)
    private String codigo;

    @Column(name = "nombre", nullable = false, length = 120)
    private String nombre;

    @Column(name = "orden", nullable = false)
    private Short orden = 0;

    public String getCodigo() {
        return codigo;
    }

    /** El codigo se guarda normalizado: sin espacios extremos y en mayusculas. */
    public void setCodigo(String codigo) {
        this.codigo = codigo == null ? null : codigo.trim().toUpperCase(Locale.ROOT);
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre == null ? null : nombre.trim();
    }

    public Short getOrden() {
        return orden;
    }

    /** PUT es reemplazo completo: sin orden se asume 0. */
    public void setOrden(Short orden) {
        this.orden = orden == null ? 0 : orden;
    }
}
