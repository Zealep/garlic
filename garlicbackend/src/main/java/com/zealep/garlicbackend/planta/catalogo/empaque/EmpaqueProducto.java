package com.zealep.garlicbackend.planta.catalogo.empaque;

import com.zealep.garlicbackend.catalogo.base.CatalogoSimpleEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;

/** Empaque (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "empaque_producto")
public class EmpaqueProducto extends CatalogoSimpleEntity {

    @Column(name = "peso_kg", nullable = false)
    private BigDecimal pesoKg;

    public BigDecimal getPesoKg() {
        return pesoKg;
    }

    public void setPesoKg(BigDecimal pesoKg) {
        this.pesoKg = pesoKg;
    }

    @Column(name = "unidades_por_pallet")
    private Short unidadesPorPallet;

    public Short getUnidadesPorPallet() {
        return unidadesPorPallet;
    }

    public void setUnidadesPorPallet(Short unidadesPorPallet) {
        this.unidadesPorPallet = unidadesPorPallet;
    }

    @Column(name = "lleva_etiqueta", nullable = false)
    private boolean llevaEtiqueta = false;

    public boolean isLlevaEtiqueta() {
        return llevaEtiqueta;
    }

    /** PUT es reemplazo completo: sin valor se asume no. */
    public void setLlevaEtiqueta(Boolean valor) {
        this.llevaEtiqueta = valor != null && valor;
    }
}
