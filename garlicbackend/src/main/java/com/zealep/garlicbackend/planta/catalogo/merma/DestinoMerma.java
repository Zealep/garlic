package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.CatalogoSimpleEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

/** Destino de merma (ERP, catalogo de planta: docs/erp/outcomes/E2.md). */
@Entity
@Table(name = "destino_merma")
public class DestinoMerma extends CatalogoSimpleEntity {

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false)
    private TipoDestinoMerma tipo;

    public TipoDestinoMerma getTipo() {
        return tipo;
    }

    public void setTipo(TipoDestinoMerma tipo) {
        this.tipo = tipo;
    }
}
