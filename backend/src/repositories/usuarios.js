// Personal municipal: usuarios con roles OPERADOR/ADMIN y áreas asignadas.
// Los ciudadanos (rol CIUDADANO) y el usuario técnico "sistema" no se exponen aquí.
const db = require("../db");
const C = require("../catalogo");
const { hashPassword } = require("../services/auth");

const ROLES_PERSONAL = ["OPERADOR", "ADMIN"];

const BASE = `
SELECT u.id, u.correo, u.nombres, u.apellidos, u.activo, u.creado_en, u.contrasena_hash,
       GROUP_CONCAT(DISTINCT r.codigo) AS roles,
       GROUP_CONCAT(DISTINCT a.codigo) AS areas
FROM usuarios u
LEFT JOIN usuario_roles ur ON ur.usuario_id = u.id
LEFT JOIN roles r ON r.id = ur.rol_id
LEFT JOIN usuario_areas ua ON ua.usuario_id = u.id
LEFT JOIN areas a ON a.id = ua.area_id`;

const lista = (s) => (s ? String(s).split(",") : []);

function mapRow(r, { conHash = false } = {}) {
  const u = {
    id: Number(r.id),
    correo: r.correo,
    nombres: r.nombres,
    apellidos: r.apellidos,
    activo: Boolean(r.activo),
    creadoEn: r.creado_en,
    roles: lista(r.roles),
    areas: lista(r.areas),
  };
  if (conHash) u.contrasenaHash = r.contrasena_hash;
  return u;
}

async function porCorreo(correo) {
  const [r] = await db.query(`${BASE} WHERE u.correo = ? GROUP BY u.id`, [String(correo).trim().toLowerCase()]);
  return r ? mapRow(r, { conHash: true }) : null;
}

async function porId(id) {
  const [r] = await db.query(`${BASE} WHERE u.id = ? GROUP BY u.id`, [id]);
  return r ? mapRow(r) : null;
}

async function listarPersonal() {
  const rows = await db.query(
    `${BASE} WHERE u.correo <> ? GROUP BY u.id
     HAVING SUM(r.codigo IN (?)) > 0
     ORDER BY u.nombres, u.apellidos`,
    [C.SISTEMA.correo, ROLES_PERSONAL]
  );
  return rows.map((r) => mapRow(r));
}

async function asignar(conn, usuarioId, roles, areas) {
  await db.query("DELETE FROM usuario_roles WHERE usuario_id = ?", [usuarioId], conn);
  if (roles.length) {
    await db.query(
      "INSERT INTO usuario_roles (usuario_id, rol_id) SELECT ?, id FROM roles WHERE codigo IN (?)",
      [usuarioId, roles], conn
    );
  }
  await db.query("DELETE FROM usuario_areas WHERE usuario_id = ?", [usuarioId], conn);
  if (areas.length) {
    await db.query(
      "INSERT INTO usuario_areas (usuario_id, area_id) SELECT ?, id FROM areas WHERE codigo IN (?)",
      [usuarioId, areas], conn
    );
  }
}

function validar({ correo, nombres, roles = [], areas = [] }, { parcial = false } = {}) {
  const err = (m) => Object.assign(new Error(m), { status: 400 });
  if (!parcial || correo !== undefined) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo || "")) throw err("Correo inválido");
  }
  if (!parcial || nombres !== undefined) {
    if (!String(nombres || "").trim()) throw err("El nombre es obligatorio");
  }
  if (!Array.isArray(roles) || !roles.length || roles.some((r) => !ROLES_PERSONAL.includes(r))) {
    throw err(`Asigne al menos un rol válido: ${ROLES_PERSONAL.join(", ")}`);
  }
  const codigosArea = C.AREAS.map(([c]) => c);
  if (!Array.isArray(areas) || areas.some((a) => !codigosArea.includes(a))) throw err("Área inválida");
}

const validarContrasena = (c) => {
  if (String(c || "").length < 8) {
    throw Object.assign(new Error("La contraseña debe tener al menos 8 caracteres"), { status: 400 });
  }
};

async function crear(datos) {
  validar(datos);
  validarContrasena(datos.contrasena);
  const id = await db.transaction(async (conn) => {
    const r = await db.query(
      "INSERT INTO usuarios (correo, contrasena_hash, nombres, apellidos) VALUES (?, ?, ?, ?)",
      [datos.correo.trim().toLowerCase(), hashPassword(datos.contrasena), datos.nombres.trim(), (datos.apellidos || "").trim()],
      conn
    );
    await asignar(conn, r.insertId, datos.roles, datos.areas || []);
    await db.audit("crear_usuario", { usuarioId: r.insertId, roles: datos.roles }, conn);
    return r.insertId;
  });
  return porId(id);
}

async function actualizar(id, datos) {
  validar(datos, { parcial: true });
  if (datos.contrasena) validarContrasena(datos.contrasena);
  await db.transaction(async (conn) => {
    const [u] = await db.query("SELECT id, correo FROM usuarios WHERE id = ? FOR UPDATE", [id], conn);
    if (!u || u.correo === C.SISTEMA.correo) throw Object.assign(new Error("Usuario no encontrado"), { status: 404 });
    const sets = [];
    const vals = [];
    if (datos.nombres !== undefined) sets.push("nombres = ?"), vals.push(String(datos.nombres).trim());
    if (datos.apellidos !== undefined) sets.push("apellidos = ?"), vals.push(String(datos.apellidos).trim());
    if (datos.activo !== undefined) sets.push("activo = ?"), vals.push(Boolean(datos.activo));
    if (datos.contrasena) sets.push("contrasena_hash = ?"), vals.push(hashPassword(datos.contrasena));
    if (sets.length) await db.query(`UPDATE usuarios SET ${sets.join(", ")} WHERE id = ?`, [...vals, id], conn);
    await asignar(conn, id, datos.roles, datos.areas || []);
    await db.audit("actualizar_usuario", { usuarioId: id, roles: datos.roles, activo: datos.activo }, conn);
  });
  return porId(id);
}

async function contarAdminsActivos() {
  const [r] = await db.query(
    `SELECT COUNT(DISTINCT u.id) AS n FROM usuarios u
     JOIN usuario_roles ur ON ur.usuario_id = u.id JOIN roles r ON r.id = ur.rol_id
     WHERE r.codigo = 'ADMIN' AND u.activo = TRUE AND u.correo <> ?`,
    [C.SISTEMA.correo]
  );
  return Number(r.n);
}

async function listarAreas() {
  const rows = await db.query("SELECT codigo, nombre, activa FROM areas ORDER BY nombre");
  return rows.map((a) => ({ codigo: a.codigo, nombre: a.nombre, activa: Boolean(a.activa) }));
}

async function actualizarArea(codigo, { nombre, activa }) {
  const sets = [];
  const vals = [];
  if (nombre !== undefined) {
    if (!String(nombre).trim()) throw Object.assign(new Error("El nombre es obligatorio"), { status: 400 });
    sets.push("nombre = ?"), vals.push(String(nombre).trim());
  }
  if (activa !== undefined) sets.push("activa = ?"), vals.push(Boolean(activa));
  if (!sets.length) throw Object.assign(new Error("Nada que actualizar"), { status: 400 });
  const r = await db.query(`UPDATE areas SET ${sets.join(", ")} WHERE codigo = ?`, [...vals, codigo]);
  if (!r.affectedRows) throw Object.assign(new Error("Área no encontrada"), { status: 404 });
  await db.audit("actualizar_area", { area: codigo, nombre, activa });
  const [a] = await db.query("SELECT codigo, nombre, activa FROM areas WHERE codigo = ?", [codigo]);
  return { codigo: a.codigo, nombre: a.nombre, activa: Boolean(a.activa) };
}

module.exports = {
  ROLES_PERSONAL, porCorreo, porId, listarPersonal, crear, actualizar,
  contarAdminsActivos, listarAreas, actualizarArea,
};
