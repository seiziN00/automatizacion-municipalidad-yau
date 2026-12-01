-- Extensión del esquema para la API Express actual. Idempotente: se puede
-- ejecutar varias veces (lo aplica `npm run db:seed` en backend/).
-- Requiere haber ejecutado antes schema.sql. No modifica tablas existentes.

-- Datos del ciudadano que el portal recoge sin cuenta (Ley 29733: sólo lo mínimo).
CREATE TABLE IF NOT EXISTS ciudadanos (
    usuario_id BIGINT UNSIGNED PRIMARY KEY,
    dni CHAR(8) NOT NULL UNIQUE,
    correo_contacto VARCHAR(254) NULL,
    telefono VARCHAR(30) NULL,
    consentimiento_en DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
) ENGINE=InnoDB;

-- Resultado de la clasificación automática y referencia pública (UUID) usada por la API.
CREATE TABLE IF NOT EXISTS clasificaciones_expediente (
    expediente_id BIGINT UNSIGNED PRIMARY KEY,
    uuid CHAR(36) NOT NULL UNIQUE,
    categoria VARCHAR(40) NOT NULL,
    confianza DECIMAL(7,6) NULL,
    alternativas JSON NULL,
    area_id INT UNSIGNED NOT NULL,
    puntaje SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    motivos JSON NULL,
    palabras_clave JSON NULL,
    requiere_revision BOOLEAN NOT NULL DEFAULT FALSE,
    paginas INT UNSIGNED NULL,
    INDEX ix_clasificaciones_categoria (categoria),
    FOREIGN KEY (expediente_id) REFERENCES expedientes(id),
    FOREIGN KEY (area_id) REFERENCES areas(id)
) ENGINE=InnoDB;

-- Datos de contacto declarados en cada solicitud (instantánea por expediente).
-- Una nueva solicitud con el mismo DNI no altera los expedientes anteriores.
CREATE TABLE IF NOT EXISTS contactos_expediente (
    expediente_id BIGINT UNSIGNED PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    dni CHAR(8) NOT NULL,
    correo VARCHAR(254) NULL,
    telefono VARCHAR(30) NULL,
    INDEX ix_contactos_dni (dni),
    FOREIGN KEY (expediente_id) REFERENCES expedientes(id)
) ENGINE=InnoDB;

-- Numeración anual de expedientes. Se bloquea con SELECT ... FOR UPDATE.
CREATE TABLE IF NOT EXISTS secuencias_expediente (
    anio SMALLINT UNSIGNED PRIMARY KEY,
    ultimo INT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- Bitácora de auditoría (solo inserción).
CREATE TABLE IF NOT EXISTS auditoria (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ocurrido_en DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    accion VARCHAR(64) NOT NULL,
    expediente_id BIGINT UNSIGNED NULL,
    detalle JSON NULL,
    INDEX ix_auditoria_fecha (ocurrido_en),
    INDEX ix_auditoria_expediente (expediente_id),
    FOREIGN KEY (expediente_id) REFERENCES expedientes(id)
) ENGINE=InnoDB;
