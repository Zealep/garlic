-- =====================================================================
-- ERP E2: catalogos de planta (docs/erp/outcomes/E2.md). Solo tablas nuevas: la app de compras no cambia.
-- Todos por empresa, con baja logica (activo). Los que dependen del cultivo llevan cultivo_id.
-- =====================================================================

CREATE TABLE planta (
    id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  uuid          NOT NULL REFERENCES empresa(id),
    codigo      varchar(30)   NOT NULL,
    nombre      varchar(120)  NOT NULL,
    propia      boolean       NOT NULL DEFAULT true,
    ubicacion   varchar(200),
    orden       smallint      NOT NULL DEFAULT 0,
    activo      boolean       NOT NULL DEFAULT true,
    created_at  timestamptz   NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_at  timestamptz   NOT NULL DEFAULT now(),
    updated_by  uuid,
    CONSTRAINT uq_planta UNIQUE (empresa_id, codigo)
);
COMMENT ON TABLE planta IS 'Plantas de proceso: propia o de un tercero que presta maquila.';

CREATE TABLE categoria_producto (
    id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  uuid          NOT NULL REFERENCES empresa(id),
    cultivo_id  uuid          NOT NULL REFERENCES cultivo(id),
    codigo      varchar(30)   NOT NULL,
    nombre      varchar(120)  NOT NULL,
    exportable  boolean       NOT NULL DEFAULT true,
    orden       smallint      NOT NULL DEFAULT 0,
    activo      boolean       NOT NULL DEFAULT true,
    created_at  timestamptz   NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_at  timestamptz   NOT NULL DEFAULT now(),
    updated_by  uuid,
    CONSTRAINT uq_categoria_producto UNIQUE (empresa_id, cultivo_id, codigo)
);
COMMENT ON TABLE categoria_producto IS 'Categorias de producto terminado (CAT 1, CAT B, INDUSTRIAL). exportable cuenta para el rendimiento.';

CREATE TABLE presentacion (
    id                 uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id         uuid          NOT NULL REFERENCES empresa(id),
    cultivo_id         uuid          NOT NULL REFERENCES cultivo(id),
    codigo             varchar(30)   NOT NULL,
    nombre             varchar(120)  NOT NULL,
    bulbos_por_unidad  smallint,
    peso_unidad_kg     numeric(8,3),
    orden              smallint      NOT NULL DEFAULT 0,
    activo             boolean       NOT NULL DEFAULT true,
    created_at         timestamptz   NOT NULL DEFAULT now(),
    created_by         uuid,
    updated_at         timestamptz   NOT NULL DEFAULT now(),
    updated_by         uuid,
    CONSTRAINT uq_presentacion UNIQUE (empresa_id, cultivo_id, codigo),
    CONSTRAINT ck_presentacion_bulbos CHECK (bulbos_por_unidad IS NULL OR bulbos_por_unidad > 0),
    CONSTRAINT ck_presentacion_peso CHECK (peso_unidad_kg IS NULL OR peso_unidad_kg > 0)
);
COMMENT ON TABLE presentacion IS 'Como se presenta el producto: suelto, mallitas de n bulbos, bolsa de malla de 5 lb...';

CREATE TABLE calibre_planta (
    id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  uuid          NOT NULL REFERENCES empresa(id),
    cultivo_id  uuid          NOT NULL REFERENCES cultivo(id),
    codigo      varchar(30)   NOT NULL,
    nombre      varchar(120)  NOT NULL,
    todos       boolean       NOT NULL DEFAULT false,
    orden       smallint      NOT NULL DEFAULT 0,
    activo      boolean       NOT NULL DEFAULT true,
    created_at  timestamptz   NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_at  timestamptz   NOT NULL DEFAULT now(),
    updated_by  uuid,
    CONSTRAINT uq_calibre_planta UNIQUE (empresa_id, cultivo_id, codigo)
);
COMMENT ON TABLE calibre_planta IS 'Calibres del producto terminado (C5, C6, C7; CB = todos juntos). Distinto del calibre de la evaluacion en campo.';

CREATE TABLE calibre_planta_rango (
    calibre_planta_id  uuid          NOT NULL REFERENCES calibre_planta(id) ON DELETE CASCADE,
    orden              integer       NOT NULL,
    dimension          varchar(30),
    min_mm             numeric(4,1)  NOT NULL,
    max_mm             numeric(4,1),
    PRIMARY KEY (calibre_planta_id, orden),
    CONSTRAINT ck_calibre_planta_rango CHECK (min_mm >= 0 AND (max_mm IS NULL OR max_mm > min_mm))
);
COMMENT ON TABLE calibre_planta_rango IS 'Rangos en mm de un calibre; dimension opcional (MEDIO / ENTERO segun el cliente, P1). Sin max_mm = a mas.';

CREATE TABLE empaque_producto (
    id                   uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id           uuid          NOT NULL REFERENCES empresa(id),
    codigo               varchar(30)   NOT NULL,
    nombre               varchar(120)  NOT NULL,
    peso_kg              numeric(8,2)  NOT NULL,
    unidades_por_pallet  smallint,
    lleva_etiqueta       boolean       NOT NULL DEFAULT false,
    orden                smallint      NOT NULL DEFAULT 0,
    activo               boolean       NOT NULL DEFAULT true,
    created_at           timestamptz   NOT NULL DEFAULT now(),
    created_by           uuid,
    updated_at           timestamptz   NOT NULL DEFAULT now(),
    updated_by           uuid,
    CONSTRAINT uq_empaque_producto UNIQUE (empresa_id, codigo),
    CONSTRAINT ck_empaque_producto_peso CHECK (peso_kg > 0),
    CONSTRAINT ck_empaque_producto_pallet CHECK (unidades_por_pallet IS NULL OR unidades_por_pallet > 0)
);
COMMENT ON TABLE empaque_producto IS 'Empaques de producto terminado (cajas, sacos de malla) y cuantos entran por pallet.';

CREATE TABLE tipo_merma (
    id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id    uuid          NOT NULL REFERENCES empresa(id),
    cultivo_id    uuid          NOT NULL REFERENCES cultivo(id),
    codigo        varchar(30)   NOT NULL,
    nombre        varchar(120)  NOT NULL,
    se_pesa       boolean       NOT NULL DEFAULT true,
    reprocesable  boolean       NOT NULL DEFAULT false,
    orden         smallint      NOT NULL DEFAULT 0,
    activo        boolean       NOT NULL DEFAULT true,
    created_at    timestamptz   NOT NULL DEFAULT now(),
    created_by    uuid,
    updated_at    timestamptz   NOT NULL DEFAULT now(),
    updated_by    uuid,
    CONSTRAINT uq_tipo_merma UNIQUE (empresa_id, cultivo_id, codigo)
);
COMMENT ON TABLE tipo_merma IS 'Perdidas del proceso: secado, descarte, paja, merma de peso.';

CREATE TABLE destino_merma (
    id          uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  uuid          NOT NULL REFERENCES empresa(id),
    codigo      varchar(30)   NOT NULL,
    nombre      varchar(120)  NOT NULL,
    tipo        varchar(20)   NOT NULL,
    orden       smallint      NOT NULL DEFAULT 0,
    activo      boolean       NOT NULL DEFAULT true,
    created_at  timestamptz   NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_at  timestamptz   NOT NULL DEFAULT now(),
    updated_by  uuid,
    CONSTRAINT uq_destino_merma UNIQUE (empresa_id, codigo),
    CONSTRAINT ck_destino_merma_tipo CHECK (tipo IN ('VENTA', 'REPROCESO', 'DESECHO'))
);
COMMENT ON TABLE destino_merma IS 'A donde va la merma o el descarte (venta nacional, reproceso, desecho).';

CREATE TABLE insumo (
    id            uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id    uuid           NOT NULL REFERENCES empresa(id),
    codigo        varchar(30)    NOT NULL,
    nombre        varchar(120)   NOT NULL,
    unidad        varchar(20)    NOT NULL,
    stock_minimo  numeric(12,2),
    orden         smallint       NOT NULL DEFAULT 0,
    activo        boolean        NOT NULL DEFAULT true,
    created_at    timestamptz    NOT NULL DEFAULT now(),
    created_by    uuid,
    updated_at    timestamptz    NOT NULL DEFAULT now(),
    updated_by    uuid,
    CONSTRAINT uq_insumo UNIQUE (empresa_id, codigo),
    CONSTRAINT ck_insumo_stock_minimo CHECK (stock_minimo IS NULL OR stock_minimo >= 0)
);
COMMENT ON TABLE insumo IS 'Insumos de planta (cajas, mallas, etiquetas, pallets, esquineros, zunchos...). El stock llega con el kardex (E3+).';

CREATE TABLE trabajador_planta (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  uuid        NOT NULL REFERENCES empresa(id),
    persona_id  uuid        NOT NULL UNIQUE REFERENCES persona(id),
    activo      boolean     NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    created_by  uuid,
    updated_at  timestamptz NOT NULL DEFAULT now(),
    updated_by  uuid
);
COMMENT ON TABLE trabajador_planta IS 'Personal de planta (tareo y pago llegan en E6).';

-- Permiso de la entrega (copia del enum Permiso)
INSERT INTO permiso (codigo, grupo, descripcion, orden) VALUES
    ('planta.catalogo.editar', 'Planta', 'Administrar los catálogos de planta', 100);

-- Los perfiles semilla que ya existen (de V9 + InicializadorPerfiles) reciben el permiso, salvo el evaluador de campo
INSERT INTO perfil_permiso (perfil_id, permiso)
SELECT id, 'planta.catalogo.editar' FROM perfil
WHERE nombre IN ('Gerencia comercial', 'Administración', 'Operaciones')
ON CONFLICT DO NOTHING;
