package com.zealep.garlicbackend.planta.catalogo.planta;

import com.zealep.garlicbackend.catalogo.base.CatalogoSimpleEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Planta (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "planta")
public class Planta extends CatalogoSimpleEntity {

    @Column(name = "propia", nullable = false)
    private boolean propia = true;

    public boolean isPropia() {
        return propia;
    }

    /** PUT es reemplazo completo: sin valor se asume si. */
    public void setPropia(Boolean valor) {
        this.propia = valor == null || valor;
    }

    @Column(name = "ubicacion")
    private String ubicacion;

    public String getUbicacion() {
        return ubicacion;
    }

    public void setUbicacion(String ubicacion) {
        this.ubicacion = ubicacion == null || ubicacion.isBlank() ? null : ubicacion.trim();
    }
}
