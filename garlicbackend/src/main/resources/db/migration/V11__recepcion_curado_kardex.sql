-- =====================================================================
-- ERP E3: recepcion en planta, curado y kardex (docs/erp/outcomes/E3.md). Solo tablas y vistas nuevas:
-- no se toca ninguna tabla de la app de compras.
-- =====================================================================

-- Parametros de planta por cultivo (§2.8). Una fila por empresa y cultivo; sin fila = valores por defecto.
CREATE TABLE parametro_planta (
    empresa_id                  uuid          NOT NULL REFERENCES empresa(id),
    cultivo_id                  uuid          NOT NULL REFERENCES cultivo(id),
    tolerancia_recepcion_pct    numeric(5,2)  NOT NULL DEFAULT 2,
    tolerancia_cuadre_pct       numeric(5,2)  NOT NULL DEFAULT 2,
    rendimiento_min_pct         numeric(5,2)  NOT NULL DEFAULT 70,
    rendimiento_max_pct         numeric(5,2)  NOT NULL DEFAULT 80,
    updated_at                  timestamptz   NOT NULL DEFAULT now(),
    updated_by                  uuid,
    PRIMARY KEY (empresa_id, cultivo_id),
    CONSTRAINT ck_parametro_planta_pct CHECK (tolerancia_recepcion_pct BETWEEN 0 AND 100
        AND tolerancia_cuadre_pct BETWEEN 0 AND 100
        AND rendimiento_min_pct BETWEEN 0 AND 100 AND rendimiento_max_pct BETWEEN 0 AND 100
        AND rendimiento_min_pct <= rendimiento_max_pct)
);
COMMENT ON TABLE parametro_planta IS 'Parametros de planta por cultivo: tolerancias de recepcion y cuadre, rango de rendimiento.';

-- Recepcion: una por carga de campo. carga_id sin FK: la app puede seguir borrando cargas como hoy.
CREATE TABLE recepcion (
    id                 uuid           PRIMARY KEY,
    empresa_id         uuid           NOT NULL REFERENCES empresa(id),
    lote_id            uuid           NOT NULL REFERENCES lote(id),
    carga_id           uuid           NOT NULL,
    planta_id          uuid           NOT NULL REFERENCES planta(id),
    fecha_hora         timestamptz    NOT NULL,
    kg_bruto           numeric(12,2)  NOT NULL,
    destare_kg         numeric(12,2)  NOT NULL DEFAULT 0,
    cantidad_empaques  integer        NOT NULL DEFAULT 0,
    tipo_empaque_id    uuid           REFERENCES tipo_empaque(id),
    observacion        text,
    foto_clave         text,
    anulada            boolean        NOT NULL DEFAULT false,
    created_at         timestamptz    NOT NULL DEFAULT now(),
    created_by         uuid,
    updated_at         timestamptz    NOT NULL DEFAULT now(),
    updated_by         uuid,
    CONSTRAINT ck_recepcion_kg CHECK (kg_bruto > 0 AND destare_kg >= 0 AND destare_kg < kg_bruto),
    CONSTRAINT ck_recepcion_empaques CHECK (cantidad_empaques >= 0)
);
-- Una recepcion vigente por carga
CREATE UNIQUE INDEX uq_recepcion_carga ON recepcion (carga_id) WHERE NOT anulada;
CREATE INDEX ix_recepcion_lote ON recepcion (lote_id);
COMMENT ON TABLE recepcion IS 'Llegada a planta de una carga de campo: peso bruto obligatorio, destare, empaques, foto del ticket.';

-- Curado o secado de uno o varios lotes de campo
CREATE TABLE curado (
    id            uuid           PRIMARY KEY,
    empresa_id    uuid           NOT NULL REFERENCES empresa(id),
    planta_id     uuid           NOT NULL REFERENCES planta(id),
    fecha_inicio  date           NOT NULL,
    fecha_fin     date,
    kg_salida     numeric(12,2),
    observacion   text,
    created_at    timestamptz    NOT NULL DEFAULT now(),
    created_by    uuid,
    updated_at    timestamptz    NOT NULL DEFAULT now(),
    updated_by    uuid,
    CONSTRAINT ck_curado_cierre CHECK ((fecha_fin IS NULL) = (kg_salida IS NULL)),
    CONSTRAINT ck_curado_salida CHECK (kg_salida IS NULL OR kg_salida >= 0),
    CONSTRAINT ck_curado_fechas CHECK (fecha_fin IS NULL OR fecha_fin >= fecha_inicio)
);
COMMENT ON TABLE curado IS 'Curado o secado: abierto con kg de entrada por lote; cerrado con fecha_fin y kg_salida.';

CREATE TABLE curado_lote (
    curado_id   uuid           NOT NULL REFERENCES curado(id) ON DELETE CASCADE,
    lote_id     uuid           NOT NULL REFERENCES lote(id),
    kg_entrada  numeric(12,2)  NOT NULL,
    kg_salida   numeric(12,2),
    PRIMARY KEY (curado_id, lote_id),
    CONSTRAINT ck_curado_lote_kg CHECK (kg_entrada > 0 AND (kg_salida IS NULL OR kg_salida >= 0))
);
CREATE INDEX ix_curado_lote_lote ON curado_lote (lote_id);
COMMENT ON TABLE curado_lote IS 'Kg de cada lote de campo en un curado; kg_salida = salida del curado prorrateada por kg de entrada.';

-- Kardex unico (§2.6). Inmutable: se corrige con otro movimiento.
CREATE TABLE movimiento_inventario (
    id               uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
    empresa_id       uuid           NOT NULL REFERENCES empresa(id),
    fecha            timestamptz    NOT NULL,
    tipo_item        varchar(15)    NOT NULL,
    lote_id          uuid           REFERENCES lote(id),
    tipo_movimiento  varchar(15)    NOT NULL,
    kg               numeric(12,2)  NOT NULL,
    cantidad         numeric(12,2),
    costo_unitario   numeric(12,4),
    importe          numeric(14,2),
    origen           varchar(20)    NOT NULL,
    origen_id        uuid           NOT NULL,
    motivo           text,
    usuario_id       uuid,
    created_at       timestamptz    NOT NULL DEFAULT now(),
    CONSTRAINT ck_mov_tipo_item CHECK (tipo_item IN ('MP', 'PROCESO', 'PT', 'INSUMO')),
    CONSTRAINT ck_mov_tipo CHECK (tipo_movimiento IN ('INGRESO', 'CONSUMO', 'AJUSTE', 'SALIDA')),
    CONSTRAINT ck_mov_mp_lote CHECK (tipo_item <> 'MP' OR lote_id IS NOT NULL)
);
CREATE INDEX ix_mov_lote ON movimiento_inventario (lote_id) WHERE lote_id IS NOT NULL;
CREATE INDEX ix_mov_origen ON movimiento_inventario (origen, origen_id);
COMMENT ON TABLE movimiento_inventario IS 'Kardex: ingresos (+kg), consumos, ajustes y salidas (-kg). Stock = suma. Inmutable.';

CREATE FUNCTION movimiento_inventario_inmutable() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'movimiento_inventario es inmutable: corrija con un movimiento nuevo';
END;
$$;
CREATE TRIGGER tg_movimiento_inventario_inmutable BEFORE UPDATE OR DELETE ON movimiento_inventario
    FOR EACH ROW EXECUTE FUNCTION movimiento_inventario_inmutable();

-- Estado del lote de campo en planta (derivado). E4 agrega EN_PROCESO y PROCESADO.
CREATE VIEW lote_planta AS
SELECT l.id AS lote_id,
       l.empresa_id,
       c.cargas,
       c.kg_campo,
       coalesce(r.recibidas, 0) AS recibidas,
       coalesce(r.kg_bruto, 0) AS kg_bruto_recibido,
       coalesce(r.kg_neto, 0) AS kg_neto_recibido,
       coalesce(m.stock_kg, 0) AS stock_kg,
       coalesce(cu.abiertos, 0) > 0 AS en_curado,
       CASE
           WHEN coalesce(cu.abiertos, 0) > 0 THEN 'EN_CURADO'
           WHEN coalesce(r.recibidas, 0) = 0 THEN 'POR_RECIBIR'
           WHEN r.recibidas < c.cargas THEN 'RECIBIDO_PARCIAL'
           ELSE 'RECIBIDO'
       END AS estado
FROM lote l
JOIN (SELECT lote_id, count(*) AS cargas, sum(kg) AS kg_campo FROM carga GROUP BY lote_id) c ON c.lote_id = l.id
LEFT JOIN (SELECT r.lote_id, count(*) AS recibidas, sum(r.kg_bruto) AS kg_bruto,
                  sum(r.kg_bruto - r.destare_kg) AS kg_neto
           FROM recepcion r
           -- solo recepciones de cargas que siguen existiendo en campo
           WHERE NOT r.anulada AND EXISTS (SELECT 1 FROM carga g WHERE g.id = r.carga_id)
           GROUP BY r.lote_id) r ON r.lote_id = l.id
LEFT JOIN (SELECT lote_id, sum(kg) AS stock_kg FROM movimiento_inventario WHERE tipo_item = 'MP'
           GROUP BY lote_id) m ON m.lote_id = l.id
LEFT JOIN (SELECT cl.lote_id, count(*) AS abiertos FROM curado_lote cl JOIN curado cu ON cu.id = cl.curado_id
           WHERE cu.kg_salida IS NULL GROUP BY cl.lote_id) cu ON cu.lote_id = l.id
WHERE l.estado = 'ACTIVO';
COMMENT ON VIEW lote_planta IS 'Lotes de campo activos con cargas y su estado en planta (POR_RECIBIR, RECIBIDO_PARCIAL, RECIBIDO, EN_CURADO).';

-- Permisos de la entrega (copia del enum Permiso)
INSERT INTO permiso (codigo, grupo, descripcion, orden) VALUES
    ('planta.recepcion.registrar', 'Planta', 'Registrar recepciones de materia prima y curados', 110),
    ('planta.parametro.editar', 'Planta', 'Editar los parámetros de planta (tolerancias y rendimiento)', 120);

INSERT INTO perfil_permiso (perfil_id, permiso)
SELECT id, 'planta.recepcion.registrar' FROM perfil WHERE nombre IN ('Gerencia comercial', 'Operaciones')
ON CONFLICT DO NOTHING;
INSERT INTO perfil_permiso (perfil_id, permiso)
SELECT id, 'planta.parametro.editar' FROM perfil WHERE nombre IN ('Gerencia comercial', 'Administración')
ON CONFLICT DO NOTHING;
