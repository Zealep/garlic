-- =====================================================================
-- Datos semilla (catalogos tomados del Excel "N°1 EVALUACION CAMPO AJO 2025")
-- Solo perfil dev (spring.flyway.locations). Migracion repetible e idempotente:
-- se re-ejecuta si cambia su contenido. La empresa es un placeholder.
-- =====================================================================



INSERT INTO empresa (ruc, razon_social, nombre_comercial)
VALUES ('00000000000', 'AGROEXPORTADORA DEMO S.A.C.', 'Agroexportadora Demo')
ON CONFLICT (ruc) DO NOTHING;

-- Catalogos de la empresa demo para el cultivo AJO
DO $$
DECLARE
    v_emp uuid := (SELECT id FROM empresa WHERE ruc = '00000000000');
    v_cul uuid := (SELECT id FROM cultivo WHERE codigo = 'AJO');
BEGIN
    INSERT INTO campania (empresa_id, cultivo_id, codigo, fecha_inicio, fecha_fin)
    VALUES (v_emp, v_cul, '2025', DATE '2025-01-01', DATE '2025-12-31')
    ON CONFLICT DO NOTHING;

    INSERT INTO localidad (empresa_id, nombre, tipo)
    VALUES (v_emp, 'EL PEDREGAL', 'CCPP')
    ON CONFLICT DO NOTHING;

    INSERT INTO variedad (empresa_id, cultivo_id, codigo, nombre, orden) VALUES
        (v_emp, v_cul, 'CHINO_BLANCO', 'CHINO BLANCO', 1),
        (v_emp, v_cul, 'CHINO_MORADO', 'CHINO MORADO', 2),
        (v_emp, v_cul, 'NAPURI',       'NAPURI',       3),
        (v_emp, v_cul, 'BARRANQUINO',  'BARRANQUINO',  4)
    ON CONFLICT DO NOTHING;

    INSERT INTO tipo_compra (empresa_id, cultivo_id, codigo, nombre, orden) VALUES
        (v_emp, v_cul, 'PRIMERA_5_ARRIBA', 'PRIMERA 5 ARRIBA',    1),
        (v_emp, v_cul, 'PRIMERA_45_55',    'PRIMERA 45/50 50/55', 2),
        (v_emp, v_cul, 'SEGUNDA_ESCOGIDO', 'SEGUNDA ESCOGIDO',    3),
        (v_emp, v_cul, 'ABIERTOS',         'ABIERTOS',            4)
    ON CONFLICT DO NOTHING;

    INSERT INTO clase_calidad (empresa_id, cultivo_id, codigo, nombre, orden) VALUES
        (v_emp, v_cul, 'PRIMERA',  'PRIMERA',  1),
        (v_emp, v_cul, 'ABIERTOS', 'ABIERTOS', 2)
    ON CONFLICT DO NOTHING;

    INSERT INTO calibre (empresa_id, cultivo_id, codigo, nombre, diametro_min_mm, diametro_max_mm, orden) VALUES
        (v_emp, v_cul, '45/50', '45/50', 45, 50,   1),
        (v_emp, v_cul, '50/55', '50/55', 50, 55,   2),
        (v_emp, v_cul, '50/60', '50/60', 50, 60,   3),   -- rango amplio (abarca 50/55 y 55/60)
        (v_emp, v_cul, '55/60', '55/60', 55, 60,   4),
        (v_emp, v_cul, '60/65', '60/65', 60, 65,   5),
        (v_emp, v_cul, '60/70', '60/70', 60, 70,   6),   -- rango amplio (abarca 60/65 y 65/70)
        (v_emp, v_cul, '65/70', '65/70', 65, 70,   7),
        (v_emp, v_cul, '>70',   '>70',   70, NULL, 8)
    ON CONFLICT (empresa_id, cultivo_id, codigo) DO UPDATE SET orden = EXCLUDED.orden;

    INSERT INTO tipo_humedad (empresa_id, cultivo_id, codigo, nombre, orden) VALUES
        (v_emp, v_cul, 'GOTAS_DENTRO',        'GOTAS DENTRO',            1),
        (v_emp, v_cul, 'DIENTE_MORADO',       'COLOR DIENTE MORADO',     2),
        (v_emp, v_cul, 'AGUA_APLASTADO_RAIZ', 'AGUA APLASTADO DE RAIZ',  3),
        (v_emp, v_cul, 'DIENTE_ROSA_BEIGE',   'COLOR DIENTE ROSA BEIGE', 4)
    ON CONFLICT DO NOTHING;

    INSERT INTO tipo_empaste (empresa_id, cultivo_id, codigo, nombre, orden) VALUES
        (v_emp, v_cul, 'BAJO',      'BAJO',      1),
        (v_emp, v_cul, 'MEDIO',     'MEDIO',     2),
        (v_emp, v_cul, 'BUENO',     'BUENO',     3),
        (v_emp, v_cul, 'MANDARINA', 'MANDARINA', 4)
    ON CONFLICT DO NOTHING;

    INSERT INTO tipo_dano (empresa_id, cultivo_id, codigo, nombre, es_excluyente, pide_cantidades, orden) VALUES
        (v_emp, v_cul, 'PARALISIS_CEROSA', 'PARALISIS CEROSA (Caramelo)',     false, true,  1),
        (v_emp, v_cul, 'PARALISIS_ACUOSA', 'PARALISIS ACUOSA (Dano Diente)',  false, true,  2),
        (v_emp, v_cul, 'NO_CONTIENE',      'NO CONTIENE',                     true,  false, 3)
    ON CONFLICT DO NOTHING;

    -- Punto 3: compra del lote
    INSERT INTO tipo_empaque (empresa_id, cultivo_id, codigo, nombre, peso_referencial_kg, orden) VALUES
        (v_emp, v_cul, 'MALLA', 'MALLA', 40,   1),
        (v_emp, v_cul, 'JAVA',  'JAVA',  NULL, 2),
        (v_emp, v_cul, 'SACO',  'SACO',  NULL, 3)
    ON CONFLICT DO NOTHING;

    INSERT INTO tipo_gasto (empresa_id, cultivo_id, codigo, nombre, por_carga, requiere_descripcion, orden) VALUES
        (v_emp, v_cul, 'ESTIBA_DESESTIBA', 'ESTIBA / DESESTIBA', true,  false, 1),
        (v_emp, v_cul, 'PESAJE',           'COSTO PESAJE',       true,  false, 2),
        (v_emp, v_cul, 'FLETE_INTERNO',    'FLETE INTERNO',      true,  false, 3),
        (v_emp, v_cul, 'OTROS',            'OTROS GASTOS',       false, true,  4)
    ON CONFLICT DO NOTHING;

    INSERT INTO condicion_pago (empresa_id, cultivo_id, codigo, nombre, orden) VALUES
        (v_emp, v_cul, 'CTA_BANCO', 'CTA BANCO', 1),
        (v_emp, v_cul, 'EFECTIVO',  'EFECTIVO',  2),
        (v_emp, v_cul, 'CREDITO',   'CREDITO',   3)
    ON CONFLICT DO NOTHING;

    INSERT INTO enfermedad (empresa_id, cultivo_id, codigo, nombre, nombre_cientifico, se_transmite_por_semilla, evaluar_en_campo, orden) VALUES
        (v_emp, v_cul, 'RAIZ_ROSADA',       'RAIZ ROSADA',                     NULL,                                 false, true,  1),
        (v_emp, v_cul, 'FUSARIUM',          'FUSARIUM',                        'Fusarium spp.',                      true,  true,  2),
        (v_emp, v_cul, 'PUDRICION_BLANCA',  'PUDRICION BLANCA',                'Sclerotium cepivorum',               true,  false, 3),
        (v_emp, v_cul, 'MILDIU_VELLOSO',    'MILDIU VELLOSO',                  NULL,                                 false, false, 4),
        (v_emp, v_cul, 'BOTRYTIS',          'PUDRICION DEL CUELLO',            'Botrytis spp.',                      false, false, 5),
        (v_emp, v_cul, 'PODREDUMBRE',       'PODREDUMBRE VEGETAL',             'Penicillium / Mucor / Rhizopus spp.', false, false, 6),
        (v_emp, v_cul, 'EMBELLISIA',        'MANCHA POR EMBELLISIA',           'Embellisia allii',                   false, false, 7),
        (v_emp, v_cul, 'OXIDO',             'OXIDO',                           'Puccinia allii',                     false, false, 8),
        (v_emp, v_cul, 'NEMATODO',          'NEMATODO DEL TALLO Y BULBO',      'Ditylenchus dipsaci',                false, false, 9),
        (v_emp, v_cul, 'GUSANO_ALAMBRE',    'GUSANOS DE ALAMBRE',              NULL,                                 false, false, 10),
        (v_emp, v_cul, 'ACARO_BULBO',       'ACAROS DEL BULBO',                NULL,                                 false, false, 11),
        (v_emp, v_cul, 'PENICILLIUM',       'PENICILLIUM',                     'Penicillium spp.',                   false, false, 12)
    ON CONFLICT DO NOTHING;

    -- ------------------------------------------------------------ datos de la prueba de concepto
    INSERT INTO usuario (empresa_id, nombres, dni, email, rol)
    VALUES (v_emp, 'Evaluador Demo', '40000001', 'evaluador@demo.pe', 'EVALUADOR')
    ON CONFLICT DO NOTHING;

    -- Administrador de los e2e de erp-web (solo dev): DNI 40000099, clave E2eAdmin2026 (bcrypt). Crea los usuarios
    -- de cada prueba; asi los e2e no dependen de la clave del administrador demo.
    INSERT INTO usuario (empresa_id, nombres, dni, email, rol, clave_hash, debe_cambiar_clave)
    VALUES (v_emp, 'Administrador E2E', '40000099', NULL, 'ADMIN',
            '$2a$10$u5TTb6hRyEGepFt/AVxVwOB.8Dng0rRQZxm9RVqcJFZs3IGKW65jW', false)
    ON CONFLICT DO NOTHING;

    INSERT INTO persona (empresa_id, tipo_documento, numero_documento, nombres, telefono) VALUES
        (v_emp, 'DNI', '72790829', 'KEVIN ARELY',     '987654321'),
        (v_emp, 'DNI', '41234567', 'NEIVER LAZARTE',  '912345678'),
        (v_emp, 'DNI', '29345678', 'WERNER CASCADA',  NULL),
        (v_emp, 'DNI', '30456789', 'SONIA BONAFRUTA', NULL)
    ON CONFLICT DO NOTHING;

    INSERT INTO agricultor (empresa_id, persona_id)
    SELECT v_emp, p.id FROM persona p
    WHERE p.empresa_id = v_emp AND p.numero_documento IN ('72790829', '29345678', '30456789')
    ON CONFLICT DO NOTHING;

    INSERT INTO proveedor (empresa_id, persona_id)
    SELECT v_emp, p.id FROM persona p
    WHERE p.empresa_id = v_emp AND p.numero_documento = '41234567'
    ON CONFLICT DO NOTHING;

    -- Lote modelo del Excel (LOTE #XXX MODELO): El Pedregal, zona B3 P52, Napuri
    INSERT INTO lote (empresa_id, campania_id, cultivo_id, codigo, variedad_id, agricultor_id, proveedor_id,
                      localidad_id, zona, latitud, longitud, tipo_compra_id, fecha_arrancado, fecha_corte)
    SELECT v_emp,
           (SELECT id FROM campania WHERE empresa_id = v_emp AND codigo = '2025'),
           v_cul,
           'LOTE 004',
           (SELECT id FROM variedad WHERE empresa_id = v_emp AND codigo = 'NAPURI'),
           (SELECT a.id FROM agricultor a JOIN persona p ON p.id = a.persona_id
             WHERE a.empresa_id = v_emp AND p.numero_documento = '72790829'),
           (SELECT pr.id FROM proveedor pr JOIN persona p ON p.id = pr.persona_id
             WHERE pr.empresa_id = v_emp AND p.numero_documento = '41234567'),
           (SELECT id FROM localidad WHERE empresa_id = v_emp AND nombre = 'EL PEDREGAL'),
           'B3 P52', -16.357500, -72.201900,
           (SELECT id FROM tipo_compra WHERE empresa_id = v_emp AND codigo = 'PRIMERA_5_ARRIBA'),
           DATE '2025-10-08', DATE '2025-10-10'
    ON CONFLICT DO NOTHING;

    -- ERP E2: catalogos de planta (lo que indico el cliente en el cuestionario; se ajustan desde el ERP)
    INSERT INTO planta (empresa_id, codigo, nombre, propia, orden) VALUES
        (v_emp, 'PROPIA', 'PLANTA PROPIA', true, 1)
    ON CONFLICT DO NOTHING;

    INSERT INTO categoria_producto (empresa_id, cultivo_id, codigo, nombre, exportable, orden) VALUES
        (v_emp, v_cul, 'CAT_1',      'CAT 1',      true,  1),
        (v_emp, v_cul, 'CAT_B',      'CAT B',      true,  2),
        (v_emp, v_cul, 'INDUSTRIAL', 'INDUSTRIAL', false, 3)
    ON CONFLICT DO NOTHING;

    INSERT INTO presentacion (empresa_id, cultivo_id, codigo, nombre, bulbos_por_unidad, peso_unidad_kg, orden) VALUES
        (v_emp, v_cul, 'SUELTO_CAJA',  'SUELTO EN CAJA',             NULL, NULL,  1),
        (v_emp, v_cul, 'MALLITA_3',    'MALLITA TUBULAR 3 BULBOS',   3,    NULL,  2),
        (v_emp, v_cul, 'MALLITA_4',    'MALLITA TUBULAR 4 BULBOS',   4,    NULL,  3),
        (v_emp, v_cul, 'MALLITA_5',    'MALLITA TUBULAR 5 BULBOS',   5,    NULL,  4),
        (v_emp, v_cul, 'BOLSA_5LB',    'BOLSA DE MALLA 5 LB',        NULL, 2.268, 5),
        (v_emp, v_cul, 'SUELTO_SACO',  'SUELTO EN SACO DE MALLA',    NULL, NULL,  6)
    ON CONFLICT DO NOTHING;

    INSERT INTO calibre_planta (empresa_id, cultivo_id, codigo, nombre, todos, orden) VALUES
        (v_emp, v_cul, 'C5', 'C5', false, 1),
        (v_emp, v_cul, 'C6', 'C6', false, 2),
        (v_emp, v_cul, 'C7', 'C7', false, 3),
        (v_emp, v_cul, 'CB', 'CB (todos los calibres)', true, 4)
    ON CONFLICT DO NOTHING;

    -- Rangos solo si el calibre aun no tiene (no pisa lo editado). MEDIO / ENTERO: pendiente de aclarar (P1, P2)
    INSERT INTO calibre_planta_rango (calibre_planta_id, orden, dimension, min_mm, max_mm)
    SELECT c.id, r.orden, r.dimension, r.min_mm, r.max_mm
    FROM calibre_planta c
    JOIN (VALUES ('C5', 0, 'MEDIO', 45, 55), ('C5', 1, 'ENTERO', 50, 59),
                 ('C6', 0, 'MEDIO', 55, 65), ('C6', 1, 'ENTERO', 60, 69),
                 ('C7', 0, 'MEDIO', 65, NULL), ('C7', 1, 'ENTERO', 70, NULL))
         AS r(codigo, orden, dimension, min_mm, max_mm) ON r.codigo = c.codigo
    WHERE c.empresa_id = v_emp AND c.cultivo_id = v_cul
      AND NOT EXISTS (SELECT 1 FROM calibre_planta_rango x WHERE x.calibre_planta_id = c.id);

    INSERT INTO empaque_producto (empresa_id, codigo, nombre, peso_kg, unidades_por_pallet, lleva_etiqueta, orden) VALUES
        (v_emp, 'CAJA_10',   'CAJA 10 KG',          10.00, 130, true,  1),
        (v_emp, 'CAJA_13_6', 'CAJA 13.60 KG',       13.60, 90,  true,  2),
        (v_emp, 'SACO_20',   'SACO DE MALLA 20 KG', 20.00, 60,  false, 3),
        (v_emp, 'SACO_25',   'SACO DE MALLA 25 KG', 25.00, 48,  false, 4)
    ON CONFLICT DO NOTHING;

    INSERT INTO tipo_merma (empresa_id, cultivo_id, codigo, nombre, se_pesa, reprocesable, orden) VALUES
        (v_emp, v_cul, 'SECADO',   'PÉRDIDA DE PESO POR SECADO',    true,  false, 1),
        (v_emp, v_cul, 'DESCARTE', 'DESCARTE (ABIERTO O DAÑADO)',   true,  true,  2),
        (v_emp, v_cul, 'PAJA',     'PAJA',                          true,  false, 3),
        (v_emp, v_cul, 'MERMA',    'MERMA DE PESO',                 false, false, 4)
    ON CONFLICT DO NOTHING;

    INSERT INTO destino_merma (empresa_id, codigo, nombre, tipo, orden) VALUES
        (v_emp, 'MERCADO_LOCAL',   'MERCADO LOCAL',   'VENTA',     1),
        (v_emp, 'OTRO_EXPORTADOR', 'OTRO EXPORTADOR', 'VENTA',     2),
        (v_emp, 'REPROCESO',       'REPROCESO',       'REPROCESO', 3),
        (v_emp, 'DESECHO',         'DESECHO',         'DESECHO',   4)
    ON CONFLICT DO NOTHING;

    INSERT INTO insumo (empresa_id, codigo, nombre, unidad, orden) VALUES
        (v_emp, 'CAJA_10',     'CAJA 10 KG',         'UND',    1),
        (v_emp, 'CAJA_13_6',   'CAJA 13.60 KG',      'UND',    2),
        (v_emp, 'MALLA',       'MALLA',              'UND',    3),
        (v_emp, 'ETIQUETA',    'ETIQUETA',           'UND',    4),
        (v_emp, 'PALLET',      'PALLET DE MADERA',   'UND',    5),
        (v_emp, 'ESQUINERO',   'ESQUINERO',          'UND',    6),
        (v_emp, 'ZUNCHO',      'ZUNCHO',             'ROLLO',  7),
        (v_emp, 'GRAPA',       'GRAPA',              'CAJA',   8),
        (v_emp, 'TOCA',        'TOCA',               'UND',    9)
    ON CONFLICT DO NOTHING;
END;
$$;

