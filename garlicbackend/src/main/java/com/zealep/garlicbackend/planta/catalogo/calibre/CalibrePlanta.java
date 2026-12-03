package com.zealep.garlicbackend.planta.catalogo.calibre;

import com.zealep.garlicbackend.catalogo.base.CatalogoCultivoEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import java.util.ArrayList;
import java.util.List;

/** Calibre de planta (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "calibre_planta")
public class CalibrePlanta extends CatalogoCultivoEntity {

    @Column(name = "todos", nullable = false)
    private boolean todos = false;

    public boolean isTodos() {
        return todos;
    }

    /** PUT es reemplazo completo: sin valor se asume no. */
    public void setTodos(Boolean valor) {
        this.todos = valor != null && valor;
    }

    /** Rangos en mm (uno por dimension, ej. MEDIO / ENTERO; dimension opcional). */
    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "calibre_planta_rango", joinColumns = @JoinColumn(name = "calibre_planta_id"))
    @OrderColumn(name = "orden")
    private List<RangoCalibreValor> rangos = new ArrayList<>();

    public List<RangoCalibreValor> getRangos() {
        return rangos;
    }

    public void setRangos(List<RangoCalibreValor> rangos) {
        this.rangos.clear();
        if (rangos != null) {
            this.rangos.addAll(rangos);
        }
    }
}
