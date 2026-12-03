package com.zealep.garlicbackend.planta.catalogo.planta;

import com.zealep.garlicbackend.catalogo.base.CatalogoMapper;
import org.mapstruct.Mapper;

@Mapper
public interface PlantaMapper extends CatalogoMapper<Planta, PlantaRequest, PlantaResponse> {
}
