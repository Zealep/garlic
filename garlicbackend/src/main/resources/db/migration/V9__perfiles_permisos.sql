-- =====================================================================
-- V9 (2026-12-03): perfiles y permisos del ERP (docs/erp/PLAN.md §2.7, outcomes E1).
--   * permiso: catalogo fijo (lo define el codigo); cada entrega agrega los suyos por migracion.
--   * perfil: conjunto de permisos configurable por el administrador (por empresa).
--   * usuario_perfil: a lo mas un perfil por usuario. Tabla aparte: la tabla usuario (app de compras) no cambia.
--   * Un usuario SIN perfil asignado conserva el acceso completo (como hasta hoy): esta migracion no restringe
--     a nadie. Los perfiles semilla los crea la aplicacion al arrancar (InicializadorPerfiles).
-- =====================================================================

CREATE TABLE permiso (
    codigo      varchar(60)  PRIMARY KEY,
    grupo       varchar(60)  NOT NULL,
    descripcion varchar(250) NOT NULL,
    orden       smallint     NOT NULL DEFAULT 0
);
COMMENT ON TABLE permiso IS 'Permisos del sistema (catalogo fijo, definido por el codigo).';

CREATE TABLE perfil (
    id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id  uuid         NOT NULL REFERENCES empresa(id),
    nombre      varchar(80)  NOT NULL,
    descripcion varchar(250),
    activo      boolean      NOT NULL DEFAULT true,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    updated_at  timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT uq_perfil_nombre UNIQUE (empresa_id, nombre)
);
COMMENT ON TABLE perfil IS 'Perfil de acceso: conjunto de permisos que el administrador asigna a usuarios.';

CREATE TABLE perfil_permiso (
    perfil_id uuid        NOT NULL REFERENCES perfil(id) ON DELETE CASCADE,
    permiso   varchar(60) NOT NULL REFERENCES permiso(codigo),
    PRIMARY KEY (perfil_id, permiso)
);

CREATE TABLE usuario_perfil (
    usuario_id  uuid        PRIMARY KEY REFERENCES usuario(id) ON DELETE CASCADE,
    perfil_id   uuid        NOT NULL REFERENCES perfil(id),
    asignado_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_usuario_perfil_perfil ON usuario_perfil (perfil_id);
COMMENT ON TABLE usuario_perfil IS 'Perfil del usuario. Sin fila = acceso completo.';

INSERT INTO permiso (codigo, grupo, descripcion, orden) VALUES
    ('compra.precio.ver', 'Compra en campo',
     'Ver precios de compra: fijación de precio, precio y total de cada carga, total de materia prima y C.U. MP', 10),
    ('compra.pago.ver', 'Compra en campo',
     'Ver pagos, sus comprobantes, total pagado, saldo y pendientes de pago', 20),
    ('compra.costo.ver', 'Compra en campo',
     'Ver gastos vinculados, sus comprobantes, costo y C.U. puesto en packing', 30),
    ('compra.registrar', 'Compra en campo',
     'Registrar o borrar fijación de precio, cargas, gastos, pagos y comprobantes', 40);
