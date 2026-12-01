// Acceso a MySQL/MariaDB (municipalidad_yau) mediante un pool mysql2/promise.
// Contrato: ver database/README.md ("Contrato para el backend").
//  - Todas las fechas se manejan en UTC (time_zone de sesión y timezone 'Z').
//  - Las operaciones de varias sentencias usan transaction(); los cambios de
//    estado bloquean el expediente con SELECT ... FOR UPDATE.
const mysql = require("mysql2/promise");
const { db: cfg } = require("./config");

const pool = mysql.createPool({
  host: cfg.host,
  port: cfg.port,
  user: cfg.user,
  password: cfg.password,
  database: cfg.database,
  connectionLimit: cfg.connectionLimit,
  waitForConnections: true,
  charset: "utf8mb4_unicode_ci",
  timezone: "Z",
  dateStrings: false,
  supportBigNumbers: true,
  bigNumberStrings: false,
});

// Cada conexión física nueva usa UTC para CURRENT_TIMESTAMP y conversiones.
pool.pool.on("connection", (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

/** Ejecuta una sentencia con parámetros y devuelve las filas (o el ResultSetHeader). */
async function query(sql, params = [], conn = pool) {
  const [rows] = await conn.query(sql, params);
  return rows;
}

// Interbloqueo (1213) o espera de bloqueo agotada (1205): InnoDB ya revirtió;
// la transacción completa puede reintentarse con seguridad.
const REINTENTABLES = new Set(["ER_LOCK_DEADLOCK", "ER_LOCK_WAIT_TIMEOUT"]);
const MAX_INTENTOS = 3;

/**
 * Ejecuta fn(conn) dentro de una transacción; hace rollback ante cualquier error
 * y reintenta (hasta 3 veces) si fue un interbloqueo. fn debe ser re-ejecutable:
 * sin efectos externos (archivos, correo, sockets) dentro de la transacción.
 */
async function transaction(fn) {
  for (let intento = 1; ; intento++) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const result = await fn(conn);
      await conn.commit();
      return result;
    } catch (err) {
      await conn.rollback().catch(() => {});
      if (!REINTENTABLES.has(err.code) || intento >= MAX_INTENTOS) throw err;
      await new Promise((r) => setTimeout(r, 20 * intento + Math.random() * 30));
    } finally {
      conn.release();
    }
  }
}

/**
 * Registra un evento en la bitácora (solo inserción).
 * `detalle.expedienteId` se guarda en su propia columna; el resto como JSON.
 * Pase `conn` para que la auditoría sea parte de la misma transacción.
 */
async function audit(accion, detalle = {}, conn = pool) {
  const { expedienteId = null, ...resto } = detalle;
  await query(
    "INSERT INTO auditoria (ocurrido_en, accion, expediente_id, detalle) VALUES (?, ?, ?, ?)",
    [new Date(), accion, expedienteId, JSON.stringify(resto)],
    conn
  );
}

/** Verifica conectividad y que la extensión/catálogos estén instalados. */
async function ping() {
  const rows = await query(
    "SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name IN ('expedientes', 'clasificaciones_expediente', 'auditoria')"
  );
  if (rows[0].n < 3) {
    throw new Error("Esquema incompleto: ejecute database/schema.sql y luego `npm run db:seed`");
  }
}

/** Convierte una columna JSON (MariaDB la devuelve como texto) a objeto. */
function json(value, fallback = null) {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

const close = () => pool.end();

module.exports = { pool, query, transaction, audit, ping, json, close };
