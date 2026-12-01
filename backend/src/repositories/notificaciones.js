// Notificaciones = alertas_estado + entregas_alerta (README: "Notificaciones").
// Forma expuesta por la API: { id, tramiteId, codigo, estado, mensaje, fecha, canales, leida }.
// `id` es el movimiento_id (clave de la alerta) como string.
const db = require("../db");
const C = require("../catalogo");

const MENSAJES = {
  registrado: (t) => `Su trámite ${t.codigo} fue registrado y derivado a ${t.areaDestino}.`,
  en_revision: (t) => `Su trámite ${t.codigo} se encuentra en revisión.`,
  observado: (t) => `Su trámite ${t.codigo} tiene observaciones. Revise los detalles.`,
  aprobado: (t) => `Su trámite ${t.codigo} fue aprobado.`,
  rechazado: (t) => `Su trámite ${t.codigo} fue rechazado.`,
  finalizado: (t) => `Su trámite ${t.codigo} ha finalizado. Puede recoger su documento.`,
};

function mensaje({ codigo, estado, areaDestino }, detalle) {
  const base = (MENSAJES[estado] || ((t) => `Su trámite ${t.codigo} cambió a ${t.estado}.`))({ codigo, estado, areaDestino });
  return detalle ? `${base} ${detalle}` : base;
}

const SELECT = `
SELECT al.movimiento_id, al.leida_en, m.etapa_codigo, m.ocurrido_en, m.observacion_publica,
       x.codigo, COALESCE(c.uuid, x.codigo) AS uuid, COALESCE(ar.nombre, ae.nombre) AS area,
       (SELECT GROUP_CONCAT(ca.codigo ORDER BY ca.id) FROM entregas_alerta ea
          JOIN canales_alerta ca ON ca.id = ea.canal_alerta_id
         WHERE ea.movimiento_id = al.movimiento_id AND ea.estado = 'ENVIADA') AS enviados
FROM alertas_estado al
JOIN movimientos_expediente m ON m.id = al.movimiento_id
JOIN expedientes x ON x.id = m.expediente_id
JOIN etapas et ON et.version_tramite_id = x.version_tramite_id AND et.codigo = m.etapa_codigo
JOIN areas ae ON ae.id = et.area_id
LEFT JOIN clasificaciones_expediente c ON c.expediente_id = x.id
LEFT JOIN areas ar ON ar.id = c.area_id`;

// Comentario automático del alta: no se repite en el mensaje al ciudadano.
const COMENTARIO_ALTA = "Registro y clasificación automática";

function mapRow(r) {
  const estado = C.aEstadoApi(r.etapa_codigo);
  const detalle = r.observacion_publica === COMENTARIO_ALTA ? "" : r.observacion_publica || "";
  const canales = ["web"];
  if ((r.enviados || "").split(",").includes("CORREO")) canales.push("email");
  return {
    id: String(r.movimiento_id),
    tramiteId: r.uuid,
    codigo: r.codigo,
    estado,
    mensaje: mensaje({ codigo: r.codigo, estado, areaDestino: r.area }, detalle),
    fecha: new Date(r.ocurrido_en).toISOString(),
    canales,
    leida: Boolean(r.leida_en),
  };
}

async function porMovimiento(movimientoId) {
  const [r] = await db.query(`${SELECT} WHERE al.movimiento_id = ?`, [movimientoId]);
  return r ? mapRow(r) : null;
}

/** Últimas 200, más recientes primero (igual que antes). */
async function listar({ codigo, tramiteId } = {}) {
  const where = [];
  const params = [];
  if (codigo) (where.push("x.codigo = ?"), params.push(codigo));
  if (tramiteId) (where.push("COALESCE(c.uuid, x.codigo) = ?"), params.push(tramiteId));
  const rows = await db.query(
    `${SELECT}${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY al.movimiento_id DESC LIMIT 200`,
    params
  );
  return rows.map(mapRow);
}

async function marcarLeida(id) {
  if (!/^\d+$/.test(String(id))) return null;
  await db.query("UPDATE alertas_estado SET leida_en = COALESCE(leida_en, ?) WHERE movimiento_id = ?", [new Date(), id]);
  return porMovimiento(id);
}

/**
 * Reserva una entrega pendiente (token + expiración en disponible_en) para
 * procesarla fuera de la transacción. Devuelve el token o null si no aplica.
 */
async function reservarEntrega(movimientoId, canal, segundos = 300) {
  const token = require("crypto").randomBytes(16);
  const r = await db.query(
    `UPDATE entregas_alerta ea JOIN canales_alerta ca ON ca.id = ea.canal_alerta_id
     SET ea.estado = 'PROCESANDO', ea.token_reserva = ?, ea.intentos = ea.intentos + 1,
         ea.disponible_en = UTC_TIMESTAMP(6) + INTERVAL ? SECOND
     WHERE ea.movimiento_id = ? AND ca.codigo = ?
       AND (ea.estado = 'PENDIENTE' OR (ea.estado = 'PROCESANDO' AND ea.disponible_en <= UTC_TIMESTAMP(6)))`,
    [token, segundos, movimientoId, canal]
  );
  return r.affectedRows ? token : null;
}

async function cerrarEntrega(movimientoId, canal, token, error = null) {
  await db.query(
    `UPDATE entregas_alerta ea JOIN canales_alerta ca ON ca.id = ea.canal_alerta_id
     SET ea.estado = ?, ea.enviada_en = ?, ea.ultimo_codigo_error = ?, ea.token_reserva = NULL,
         ea.disponible_en = UTC_TIMESTAMP(6)
     WHERE ea.movimiento_id = ? AND ca.codigo = ? AND ea.token_reserva = ?`,
    [error ? "FALLIDA" : "ENVIADA", error ? null : new Date(), error ? String(error).slice(0, 80) : null, movimientoId, canal, token]
  );
}

module.exports = { porMovimiento, listar, marcarLeida, reservarEntrega, cerrarEntrega };
