package com.zealep.garlicbackend.planta.catalogo.calibre;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.math.BigDecimal;
import java.util.Locale;

/** Fila de {@code calibre_planta_rango} (ver {@link RangoCalibre}). */
@Embeddable
public class RangoCalibreValor {

    @Column(name = "dimension", length = 30)
    private String dimension;

    @Column(name = "min_mm", nullable = false, precision = 4, scale = 1)
    private BigDecimal minMm;

    @Column(name = "max_mm", precision = 4, scale = 1)
    private BigDecimal maxMm;

    public String getDimension() {
        return dimension;
    }

    public void setDimension(String dimension) {
        this.dimension = dimension == null || dimension.isBlank() ? null : dimension.trim().toUpperCase(Locale.ROOT);
    }

    public BigDecimal getMinMm() {
        return minMm;
    }

    public void setMinMm(BigDecimal minMm) {
        this.minMm = minMm;
    }

    public BigDecimal getMaxMm() {
        return maxMm;
    }

    public void setMaxMm(BigDecimal maxMm) {
        this.maxMm = maxMm;
    }
}
