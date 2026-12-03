package com.zealep.garlicbackend.planta.catalogo.empaque;

import com.zealep.garlicbackend.catalogo.base.CatalogoMapper;
import org.mapstruct.Mapper;

@Mapper
public interface EmpaqueProductoMapper extends CatalogoMapper<EmpaqueProducto, EmpaqueProductoRequest, EmpaqueProductoResponse> {
}
