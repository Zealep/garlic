package com.zealep.garlicbackend.planta.catalogo.presentacion;

import com.zealep.garlicbackend.catalogo.base.CatalogoCultivoEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** Presentacion (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "presentacion")
public class Presentacion extends CatalogoCultivoEntity {

    @Column(name = "bulbos_por_unidad")
    private Short bulbosPorUnidad;

    public Short getBulbosPorUnidad() {
        return bulbosPorUnidad;
    }

    public void setBulbosPorUnidad(Short bulbosPorUnidad) {
        this.bulbosPorUnidad = bulbosPorUnidad;
    }

    @Column(name = "peso_unidad_kg")
    private BigDecimal pesoUnidadKg;

    public BigDecimal getPesoUnidadKg() {
        return pesoUnidadKg;
    }

    public void setPesoUnidadKg(BigDecimal pesoUnidadKg) {
        this.pesoUnidadKg = pesoUnidadKg;
    }
}
