package com.zealep.garlicbackend.planta.catalogo.categoria;

import com.zealep.garlicbackend.catalogo.base.CatalogoCultivoEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** Categoria (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "categoria_producto")
public class CategoriaProducto extends CatalogoCultivoEntity {

    @Column(name = "exportable", nullable = false)
    private boolean exportable = true;

    public boolean isExportable() {
        return exportable;
    }

    /** PUT es reemplazo completo: sin valor se asume si. */
    public void setExportable(Boolean valor) {
        this.exportable = valor == null || valor;
    }
}
