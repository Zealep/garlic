package com.zealep.garlicbackend.planta.catalogo.insumo;

import com.zealep.garlicbackend.catalogo.base.CatalogoSimpleEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** Insumo (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "insumo")
public class Insumo extends CatalogoSimpleEntity {

    @Column(name = "unidad", nullable = false)
    private String unidad;

    public String getUnidad() {
        return unidad;
    }

    public void setUnidad(String unidad) {
        this.unidad = unidad == null || unidad.isBlank() ? null : unidad.trim();
    }

    @Column(name = "stock_minimo")
    private BigDecimal stockMinimo;

    public BigDecimal getStockMinimo() {
        return stockMinimo;
    }

    public void setStockMinimo(BigDecimal stockMinimo) {
        this.stockMinimo = stockMinimo;
    }
}
