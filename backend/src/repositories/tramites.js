// Repositorio de trámites sobre el esquema municipalidad_yau.
// Devuelve objetos con la misma forma que usaba la API con db.json:
// { id (UUID), codigo, ciudadano, descripcion, archivo, categoria, confianza,
//   alternativas, areaDestino, prioridad{nivel,puntaje,motivos},
//   requiereRevisionManual, palabrasClave, estado, fechaRegistro, fechaLimite, historial }
const db = require("../db");
const C = require("../catalogo");

const httpError = (status, message) => Object.assign(new Error(message), { status });
const iso = (d) => (d ? new Date(d).toISOString() : null);

const BASE_SELECT = `
SELECT x.id AS expediente_id, COALESCE(c.uuid, x.codigo) AS uuid, x.codigo, x.descripcion, x.recibido_en, x.vence_en,
       COALESCE(k.nombre, TRIM(CONCAT(u.nombres, ' ', u.apellidos))) AS nombres,
       COALESCE(k.dni, ci.dni, '') AS dni, k.correo AS correo_contacto, k.telefono,
       COALESCE(c.categoria, tt.codigo) AS categoria, c.confianza, c.alternativas,
       COALESCE(a.nombre, ae.nombre) AS area, COALESCE(c.puntaje, 0) AS puntaje, c.motivos,
       c.palabras_clave, COALESCE(c.requiere_revision, TRUE) AS requiere_revision, c.paginas,
       COALESCE(pd.codigo, pp.codigo) AS prioridad,
       m.etapa_codigo,
       d.nombre_original, d.clave_almacenamiento, d.tamano_bytes
FROM expedientes x
-- LEFT JOIN: los expedientes creados fuera de esta API (p. ej. ventanilla)
-- siguen visibles; se completan con la versión del flujo y la etapa vigente.
LEFT JOIN clasificaciones_expediente c ON c.expediente_id = x.id
LEFT JOIN areas a ON a.id = c.area_id
LEFT JOIN contactos_expediente k ON k.expediente_id = x.id
LEFT JOIN ciudadanos ci ON ci.usuario_id = x.titular_id
JOIN usuarios u ON u.id = x.titular_id
JOIN versiones_tramite vt ON vt.id = x.version_tramite_id
JOIN tipos_tramite tt ON tt.id = vt.tipo_tramite_id
JOIN movimientos_expediente m
  ON m.id = (SELECT MAX(m2.id) FROM movimientos_expediente m2 WHERE m2.expediente_id = x.id)
JOIN etapas et ON et.version_tramite_id = x.version_tramite_id AND et.codigo = m.etapa_codigo
JOIN areas ae ON ae.id = et.area_id
LEFT JOIN prioridades pp ON pp.id = (
  SELECT p2.prioridad_id FROM predicciones_prioridad p2 WHERE p2.expediente_id = x.id ORDER BY p2.id DESC LIMIT 1)
LEFT JOIN prioridades pd ON pd.id = (
  SELECT d2.prioridad_id FROM decisiones_prioridad d2 WHERE d2.expediente_id = x.id ORDER BY d2.id DESC LIMIT 1)
LEFT JOIN documentos_expediente d
  ON d.id = (SELECT MIN(d3.id) FROM documentos_expediente d3 WHERE d3.expediente_id = x.id)`;

function mapRow(r, historial = []) {
  return {
    id: r.uuid,
    expedienteId: r.expediente_id,
    codigo: r.codigo,
    ciudadano: { nombre: r.nombres, dni: r.dni, correo: r.correo_contacto, telefono: r.telefono },
    descripcion: r.descripcion,
    archivo: r.clave_almacenamiento
      ? {
          nombre: r.nombre_original,
          ruta: Buffer.from(r.clave_almacenamiento).toString("utf8"),
          paginas: r.paginas,
          bytes: Number(r.tamano_bytes),
        }
      : null,
    categoria: r.categoria,
    confianza: r.confianza == null ? null : Number(r.confianza),
    alternativas: db.json(r.alternativas, []),
    areaDestino: r.area,
    prioridad: {
      nivel: r.prioridad ? r.prioridad.toLowerCase() : "media",
      puntaje: r.puntaje,
      motivos: db.json(r.motivos, []),
    },
    requiereRevisionManual: Boolean(r.requiere_revision),
    palabrasClave: db.json(r.palabras_clave, []),
    estado: C.aEstadoApi(r.etapa_codigo),
    fechaRegistro: iso(r.recibido_en),
    fechaLimite: iso(r.vence_en),
    historial,
  };
}

async function historiales(expedienteIds, conn) {
  if (!expedienteIds.length) return new Map();
  const rows = await db.query(
    `SELECT expediente_id, etapa_codigo, ocurrido_en, observacion_publica
     FROM movimientos_expediente WHERE expediente_id IN (?) ORDER BY id`,
    [expedienteIds],
    conn
  );
  const map = new Map();
  for (const m of rows) {
    if (!map.has(m.expediente_id)) map.set(m.expediente_id, []);
    map.get(m.expediente_id).push({
      estado: C.aEstadoApi(m.etapa_codigo),
      fecha: iso(m.ocurrido_en),
      comentario: m.observacion_publica || "",
    });
  }
  return map;
}

async function hydrate(rows, conn) {
  const hs = await historiales(rows.map((r) => r.expediente_id), conn);
  return rows.map((r) => mapRow(r, hs.get(r.expediente_id) || []));
}

/** Lista con filtros opcionales { estado, categoria, prioridad, area, q }. */
async function buscar(filtros = {}) {
  const where = [];
  const params = [];
  if (filtros.estado) (where.push("m.etapa_codigo = ?"), params.push(C.aEtapa(String(filtros.estado))));
  // String(): con el parser de Express un valor puede llegar como objeto/array
  // y mysql2 lo expandiría a fragmentos SQL `col` = 'v'.
  if (filtros.categoria) (where.push("COALESCE(c.categoria, tt.codigo) = ?"), params.push(String(filtros.categoria)));
  if (filtros.prioridad) (where.push("COALESCE(pd.codigo, pp.codigo) = ?"), params.push(String(filtros.prioridad).toUpperCase()));
  if (filtros.area) (where.push("COALESCE(a.nombre, ae.nombre) = ?"), params.push(String(filtros.area)));
  if (filtros.q) {
    const s = `%${String(filtros.q).toLowerCase()}%`;
    where.push("(LOWER(x.codigo) LIKE ? OR LOWER(COALESCE(k.nombre, u.nombres)) LIKE ?)");
    params.push(s, s);
  }
  const sql = `${BASE_SELECT}${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY x.id`;
  return hydrate(await db.query(sql, params));
}

async function uno(whereSql, params, conn) {
  const rows = await db.query(`${BASE_SELECT} WHERE ${whereSql}`, params, conn);
  return rows.length ? (await hydrate(rows, conn))[0] : null;
}

const porId = (uuid, conn) => uno("(c.uuid = ? OR (c.uuid IS NULL AND x.codigo = ?))", [String(uuid), String(uuid)], conn);
const porCodigoYDni = (codigo, dni) => uno("x.codigo = ? AND COALESCE(k.dni, ci.dni) = ?", [codigo, dni]);

async function idsCatalogo(conn) {
  const [sistema] = await db.query("SELECT id FROM usuarios WHERE correo = ?", [C.SISTEMA.correo], conn);
  const [portal] = await db.query("SELECT id FROM canales_ingreso WHERE codigo = 'PORTAL'", [], conn);
  const [modelo] = await db.query("SELECT id FROM versiones_modelo WHERE nombre = ? AND version = ?", [C.MODELO.nombre, C.MODELO.version], conn);
  const [solicitud] = await db.query("SELECT id FROM tipos_documento WHERE codigo = 'SOLICITUD'", [], conn);
  if (!sistema || !portal || !modelo || !solicitud) {
    throw httpError(503, "Catálogos no inicializados: ejecute `npm run db:seed` en backend/");
  }
  return { sistemaId: sistema.id, portalId: portal.id, modeloId: modelo.id, solicitudId: solicitud.id };
}

/** Versión publicada vigente del tipo de trámite (o del tipo por defecto). */
async function versionVigente(categoria, conn) {
  const sql = `SELECT v.id FROM versiones_tramite v JOIN tipos_tramite t ON t.id = v.tipo_tramite_id
               WHERE t.codigo = ? AND t.activo AND v.publicada_en <= UTC_TIMESTAMP(6)
               ORDER BY v.version DESC LIMIT 1`;
  const [v] = await db.query(sql, [categoria], conn);
  if (v) return v.id;
  const [def] = await db.query(sql, [C.TIPO_POR_DEFECTO], conn);
  if (!def) throw httpError(503, "No hay versiones de trámite publicadas: ejecute `npm run db:seed`");
  return def.id;
}

/**
 * Área destino: primero por nombre exacto del ML; si no coincide, el área de la
 * etapa inicial de la versión del tipo de trámite (catálogo en BD). Se registra
 * una advertencia para detectar desalineaciones con ml-service.
 */
async function areaDestino(nombre, versionId, conn) {
  if (nombre) {
    const [a] = await db.query("SELECT id FROM areas WHERE nombre = ? AND activa", [String(nombre)], conn);
    if (a) return a.id;
  }
  const [e] = await db.query(
    `SELECT e.area_id FROM etapas_iniciales i
     JOIN etapas e ON e.version_tramite_id = i.version_tramite_id AND e.codigo = i.etapa_codigo
     WHERE i.version_tramite_id = ?`,
    [versionId],
    conn
  );
  if (!e) throw httpError(503, "Versión de trámite sin etapa inicial: ejecute `npm run db:seed`");
  if (nombre) console.warn(`Área '${nombre}' no está en el catálogo; se usa el área del flujo del trámite`);
  return e.area_id;
}

/** Área para una categoría (corrección manual): por nombre o por el flujo de su tipo. */
async function areaParaCategoria(nombre, categoria, conn) {
  return areaDestino(nombre, await versionVigente(categoria, conn), conn);
}

/**
 * Ciudadano sin cuenta: usuario técnico único por DNI. Sólo se crea; nunca se
 * sobrescriben datos con entrada no verificada (el contacto va por expediente).
 * Libre de carreras: INSERT ... ON DUPLICATE KEY en lugar de leer-y-luego-insertar.
 */
async function asegurarCiudadano(ciudadano, conn) {
  const r = await db.query(
    `INSERT INTO usuarios (correo, contrasena_hash, nombres, apellidos) VALUES (?, '!', ?, '')
     ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
    [`${ciudadano.dni}@ciudadanos.muniyau.local`, ciudadano.nombre],
    conn
  );
  const usuarioId = r.insertId;
  await db.query(
    `INSERT IGNORE INTO usuario_roles (usuario_id, rol_id) SELECT ?, id FROM roles WHERE codigo = 'CIUDADANO'`,
    [usuarioId],
    conn
  );
  await db.query(
    "INSERT IGNORE INTO ciudadanos (usuario_id, dni, correo_contacto, telefono, consentimiento_en) VALUES (?, ?, ?, ?, ?)",
    [usuarioId, ciudadano.dni, ciudadano.correo, ciudadano.telefono, new Date()],
    conn
  );
  return usuarioId;
}

/**
 * Numeración anual EXP-AAAA-NNNNNN bajo bloqueo de fila (SELECT ... FOR UPDATE).
 * La fila del año se inicializa una sola vez, con el mayor número existente
 * (no COUNT, para tolerar huecos o códigos importados).
 */
async function siguienteCodigo(conn) {
  const anio = new Date().getUTCFullYear();
  let [s] = await db.query("SELECT ultimo FROM secuencias_expediente WHERE anio = ? FOR UPDATE", [anio], conn);
  if (!s) {
    await db.query(
      `INSERT IGNORE INTO secuencias_expediente (anio, ultimo)
       SELECT ?, COALESCE(MAX(CAST(SUBSTRING_INDEX(codigo, '-', -1) AS UNSIGNED)), 0)
       FROM expedientes WHERE codigo LIKE ?`,
      [anio, `EXP-${anio}-%`],
      conn
    );
    [s] = await db.query("SELECT ultimo FROM secuencias_expediente WHERE anio = ? FOR UPDATE", [anio], conn);
  }
  const n = s.ultimo + 1;
  await db.query("UPDATE secuencias_expediente SET ultimo = ? WHERE anio = ?", [n, anio], conn);
  return `EXP-${anio}-${String(n).padStart(6, "0")}`;
}

/** Inserta movimiento + alerta + entregas (si cambia el estado público). Devuelve movimiento_id. */
async function insertarMovimiento(conn, { expedienteId, etapa, actorId, comentario, conCorreo, estadoAnteriorId = null }) {
  const ahora = new Date();
  const r = await db.query(
    `INSERT INTO movimientos_expediente (expediente_id, etapa_codigo, actor_id, ocurrido_en, observacion_publica)
     VALUES (?, ?, ?, ?, ?)`,
    [expedienteId, etapa, actorId, ahora, comentario || null],
    conn
  );
  const movimientoId = r.insertId;
  const [nueva] = await db.query(
    `SELECT e.estado_id FROM etapas e JOIN expedientes x ON x.version_tramite_id = e.version_tramite_id
     WHERE x.id = ? AND e.codigo = ?`,
    [expedienteId, etapa],
    conn
  );
  if (nueva.estado_id !== estadoAnteriorId) {
    await db.query("INSERT INTO alertas_estado (movimiento_id) VALUES (?)", [movimientoId], conn);
    const canales = conCorreo ? ["PORTAL_TIEMPO_REAL", "CORREO"] : ["PORTAL_TIEMPO_REAL"];
    await db.query(
      `INSERT INTO entregas_alerta (movimiento_id, canal_alerta_id, disponible_en)
       SELECT ?, id, ? FROM canales_alerta WHERE codigo IN (?)`,
      [movimientoId, ahora, canales],
      conn
    );
  }
  return movimientoId;
}

/**
 * Alta de expediente (README: expediente + primer movimiento en una transacción).
 * datos: { uuid, ciudadano, descripcion, clasificacion, archivo?{nombre,ruta,bytes,sha256} }
 */
async function crear({ uuid, ciudadano, descripcion, clasificacion: cl, archivo }) {
  const { expedienteId, movimientoId } = await db.transaction(async (conn) => {
    const cat = await idsCatalogo(conn);
    const titularId = await asegurarCiudadano(ciudadano, conn);
    const versionId = await versionVigente(cl.categoria, conn);
    const areaId = await areaDestino(cl.area_destino, versionId, conn);
    const codigo = await siguienteCodigo(conn);
    const recibido = new Date();
    const vence = new Date(recibido.getTime() + Number(cl.plazo_dias || 0) * 86400000);
    const asunto = (descripcion || cl.categoria).replace(/\s+/g, " ").trim().slice(0, 200) || cl.categoria;

    const x = await db.query(
      `INSERT INTO expedientes (codigo, titular_id, registrado_por_id, version_tramite_id, canal_ingreso_id,
                                asunto, descripcion, recibido_en, vence_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [codigo, titularId, titularId, versionId, cat.portalId, asunto, descripcion || "", recibido, vence],
      conn
    );
    const expedienteId = x.insertId;

    await db.query(
      "INSERT INTO contactos_expediente (expediente_id, nombre, dni, correo, telefono) VALUES (?, ?, ?, ?, ?)",
      [expedienteId, ciudadano.nombre, ciudadano.dni, ciudadano.correo, ciudadano.telefono],
      conn
    );

    await db.query(
      `INSERT INTO clasificaciones_expediente (expediente_id, uuid, categoria, confianza, alternativas, area_id,
         puntaje, motivos, palabras_clave, requiere_revision, paginas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        expedienteId, uuid, cl.categoria, cl.confianza ?? null, JSON.stringify(cl.alternativas || []), areaId,
        cl.prioridad?.puntaje ?? 0, JSON.stringify(cl.prioridad?.motivos || []),
        JSON.stringify(cl.palabras_clave || []), Boolean(cl.requiere_revision_manual), cl.paginas ?? null,
      ],
      conn
    );

    await db.query(
      `INSERT INTO predicciones_prioridad (expediente_id, version_modelo_id, prioridad_id, predicho_en)
       SELECT ?, ?, id, ? FROM prioridades WHERE codigo = ?`,
      [expedienteId, cat.modeloId, recibido, String(cl.prioridad?.nivel || "media").toUpperCase()],
      conn
    );

    if (archivo) {
      await db.query(
        `INSERT INTO documentos_expediente (expediente_id, tipo_documento_id, subido_por_id, nombre_original,
           clave_almacenamiento, tamano_bytes, sha256, subido_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [expedienteId, cat.solicitudId, titularId, archivo.nombre, Buffer.from(archivo.ruta), archivo.bytes, archivo.sha256, recibido],
        conn
      );
    }

    const movimientoId = await insertarMovimiento(conn, {
      expedienteId, etapa: C.ETAPA_INICIAL, actorId: titularId,
      comentario: "Registro y clasificación automática", conCorreo: Boolean(ciudadano.correo),
    });
    await db.audit("crear_tramite", { expedienteId, tramiteId: uuid, categoria: cl.categoria }, conn);
    return { expedienteId, movimientoId };
  });
  return { tramite: await uno("x.id = ?", [expedienteId]), movimientoId };
}

/** Bloquea el expediente (SELECT ... FOR UPDATE) y devuelve su situación actual. */
async function bloquear(uuid, conn) {
  const [row] = await db.query(
    `SELECT x.id, x.version_tramite_id FROM expedientes x
     LEFT JOIN clasificaciones_expediente c ON c.expediente_id = x.id
     WHERE c.uuid = ? OR (c.uuid IS NULL AND x.codigo = ?) FOR UPDATE`,
    [String(uuid), String(uuid)],
    conn
  );
  if (!row) throw httpError(404, "Trámite no encontrado");
  // Lectura bloqueante: ve el último movimiento confirmado aunque la
  // instantánea REPEATABLE READ de la transacción sea anterior.
  const [actual] = await db.query(
    `SELECT m.etapa_codigo, e.estado_id FROM movimientos_expediente m
     JOIN etapas e ON e.version_tramite_id = ? AND e.codigo = m.etapa_codigo
     WHERE m.expediente_id = ? ORDER BY m.id DESC LIMIT 1 LOCK IN SHARE MODE`,
    [row.version_tramite_id, row.id],
    conn
  );
  return { expedienteId: row.id, versionId: row.version_tramite_id, ...actual };
}

/** Cambio de etapa validado contra `transiciones` bajo bloqueo. */
async function cambiarEstado(uuid, estadoApi, comentario, actorId = null) {
  const destino = C.aEtapa(estadoApi);
  const movimientoId = await db.transaction(async (conn) => {
    const s = await bloquear(uuid, conn); // primero el bloqueo, antes de cualquier lectura
    const { sistemaId } = await idsCatalogo(conn);
    const [permitida] = await db.query(
      "SELECT 1 AS ok FROM transiciones WHERE version_tramite_id = ? AND origen_codigo = ? AND destino_codigo = ?",
      [s.versionId, s.etapa_codigo, destino],
      conn
    );
    if (!permitida) {
      throw httpError(409, `No se puede pasar de '${C.aEstadoApi(s.etapa_codigo)}' a '${estadoApi}'`);
    }
    const [contacto] = await db.query(
      "SELECT correo FROM contactos_expediente WHERE expediente_id = ?",
      [s.expedienteId],
      conn
    );
    const id = await insertarMovimiento(conn, {
      expedienteId: s.expedienteId, etapa: destino, actorId: actorId || sistemaId, comentario,
      conCorreo: Boolean(contacto?.correo), estadoAnteriorId: s.estado_id,
    });
    await db.audit("cambiar_estado", { expedienteId: s.expedienteId, tramiteId: uuid, estado: estadoApi, usuarioId: actorId }, conn);
    return id;
  });
  return { tramite: await porId(uuid), movimientoId };
}

/** Corrección manual de categoría/área y, opcionalmente, decisión de prioridad. */
async function corregirClasificacion(uuid, { categoria, area, prioridad, revisorId = null }) {
  await db.transaction(async (conn) => {
    const s = await bloquear(uuid, conn);
    const { sistemaId } = await idsCatalogo(conn);
    const areaId = await areaParaCategoria(area, categoria, conn);
    const r0 = await db.query(
      `UPDATE clasificaciones_expediente
       SET categoria = ?, area_id = ?, requiere_revision = FALSE,
           motivos = IF(?, JSON_ARRAY_APPEND(COALESCE(motivos, JSON_ARRAY()), '$', 'Ajuste manual'), motivos)
       WHERE expediente_id = ?`,
      [categoria, areaId, Boolean(prioridad), s.expedienteId],
      conn
    );
    if (!r0.affectedRows) {
      throw httpError(409, "El expediente no fue registrado por el portal y no tiene clasificación automática");
    }
    if (prioridad) {
      const r = await db.query(
        `INSERT INTO decisiones_prioridad (expediente_id, prediccion_id, revisor_id, prioridad_id, motivo, decidido_en)
         SELECT ?, (SELECT MAX(id) FROM predicciones_prioridad WHERE expediente_id = ?), ?, id, 'Ajuste manual', ?
         FROM prioridades WHERE codigo = ?`,
        [s.expedienteId, s.expedienteId, revisorId || sistemaId, new Date(), String(prioridad).toUpperCase()],
        conn
      );
      if (!r.affectedRows) throw httpError(400, "Prioridad inválida. Use: alta, media, baja");
    }
    await db.audit("corregir_clasificacion", { expedienteId: s.expedienteId, tramiteId: uuid, categoria, prioridad, usuarioId: revisorId }, conn);
  });
  return porId(uuid);
}

module.exports = { buscar, porId, porCodigoYDni, crear, cambiarEstado, corregirClasificacion };
