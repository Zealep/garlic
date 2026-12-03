package com.zealep.garlicbackend.planta.catalogo.merma;

import com.zealep.garlicbackend.catalogo.base.CatalogoMapper;
import org.mapstruct.Mapper;

@Mapper
public interface TipoMermaMapper extends CatalogoMapper<TipoMerma, TipoMermaRequest, TipoMermaResponse> {
}
