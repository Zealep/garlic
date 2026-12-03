package com.zealep.garlicbackend.planta.catalogo.presentacion;

import com.zealep.garlicbackend.catalogo.base.CatalogoMapper;
import org.mapstruct.Mapper;

@Mapper
public interface PresentacionMapper extends CatalogoMapper<Presentacion, PresentacionRequest, PresentacionResponse> {
}
