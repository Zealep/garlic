package com.zealep.garlicbackend.planta.catalogo.planta;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record PlantaRequest(
        @NotBlank @Size(max = 30) String codigo,
        @NotBlank @Size(max = 120) String nombre,
        @PositiveOrZero Short orden,
        Boolean propia,
        @Size(max = 200) String ubicacion) {
}
