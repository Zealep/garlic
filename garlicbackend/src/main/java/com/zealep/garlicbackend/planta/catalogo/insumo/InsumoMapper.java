package com.zealep.garlicbackend.planta.catalogo.insumo;

import com.zealep.garlicbackend.catalogo.base.CatalogoMapper;
import org.mapstruct.Mapper;

@Mapper
public interface InsumoMapper extends CatalogoMapper<Insumo, InsumoRequest, InsumoResponse> {
}
