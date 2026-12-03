package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.CatalogoCultivoEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Tipo de merma (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "tipo_merma")
public class TipoMerma extends CatalogoCultivoEntity {

    @Column(name = "se_pesa", nullable = false)
    private boolean sePesa = true;

    public boolean isSePesa() {
        return sePesa;
    }

    /** PUT es reemplazo completo: sin valor se asume si. */
    public void setSePesa(Boolean valor) {
        this.sePesa = valor == null || valor;
    }

    @Column(name = "reprocesable", nullable = false)
    private boolean reprocesable = false;

    public boolean isReprocesable() {
        return reprocesable;
    }

    /** PUT es reemplazo completo: sin valor se asume no. */
    public void setReprocesable(Boolean valor) {
        this.reprocesable = valor != null && valor;
    }
}
