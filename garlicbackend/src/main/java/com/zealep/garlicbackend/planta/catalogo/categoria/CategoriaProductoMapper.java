package com.zealep.garlicbackend.planta.catalogo.categoria;

import com.zealep.garlicbackend.catalogo.base.CatalogoMapper;
import org.mapstruct.Mapper;

@Mapper
public interface CategoriaProductoMapper extends CatalogoMapper<CategoriaProducto, CategoriaProductoRequest, CategoriaProductoResponse> {
}
