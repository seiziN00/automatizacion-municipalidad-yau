#!/usr/bin/env node
// Siembra idempotente de catálogos en municipalidad_yau.
//   1. Aplica database/backend_extension.sql (CREATE TABLE IF NOT EXISTS).
//   2. Inserta/actualiza roles, canales, estados, prioridades, áreas, tipos de
//      trámite, versión 1 del flujo (etapas, etapa inicial, transiciones),
//      versión de modelo y el usuario técnico "sistema".
//   3. Publica la versión 1 sólo si aún no estaba publicada.
// Las versiones ya publicadas no se modifican, como pide database/README.md:
// sólo se verifica que coincidan con catalogo.js y, si no, el seed falla.
// Uso:  npm run db:seed     (desde backend/)
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const { db: cfg } = require("../src/config");
const C = require("../src/catalogo");
const { hashPassword } = require("../src/services/auth");

const EXTENSION_SQL = path.join(__dirname, "..", "..", "database", "backend_extension.sql");

async function ids(conn, table, key = "codigo") {
  const [rows] = await conn.query(`SELECT id, ${key} AS k FROM ${table}`);
  return Object.fromEntries(rows.map((r) => [r.k, r.id]));
}

/** Falla si una versión publicada difiere de catalogo.js (no la modifica). */
async function verificarPublicada(conn, tipo, versionId, etapas, transiciones) {
  const [e] = await conn.query(
    "SELECT codigo, estado_id, area_id, nombre, es_final FROM etapas WHERE version_tramite_id = ?",
    [versionId]
  );
  const [t] = await conn.query(
    "SELECT origen_codigo, destino_codigo FROM transiciones WHERE version_tramite_id = ?",
    [versionId]
  );
  const [[i]] = await conn.query("SELECT etapa_codigo FROM etapas_iniciales WHERE version_tramite_id = ?", [versionId]);
  const clave = (rows) => JSON.stringify(rows.map(String).sort());
  const bd = {
    etapas: clave(e.map((r) => [r.codigo, r.estado_id, r.area_id, r.nombre, Boolean(r.es_final)].join("|"))),
    trans: clave(t.map((r) => `${r.origen_codigo}>${r.destino_codigo}`)),
  };
  const cat = {
    etapas: clave(etapas.map(([, c, s, a, n, f]) => [c, s, a, n, Boolean(f)].join("|"))),
    trans: clave(transiciones.map(([, o, d]) => `${o}>${d}`)),
  };
  if (bd.etapas !== cat.etapas || bd.trans !== cat.trans || i?.etapa_codigo !== C.ETAPA_INICIAL) {
    throw new Error(
      `La versión 1 publicada de '${tipo}' difiere de catalogo.js. Las versiones publicadas son inmutables: ` +
        "publique el cambio como una nueva versión en lugar de modificarla."
    );
  }
}

async function main() {
  const conn = await mysql.createConnection({
    host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: cfg.database,
    charset: "utf8mb4_unicode_ci", timezone: "Z", multipleStatements: true,
  });
  try {
    await conn.query("SET time_zone = '+00:00'");
    await conn.query(fs.readFileSync(EXTENSION_SQL, "utf8"));
    console.log("✓ Extensión de esquema aplicada (database/backend_extension.sql)");

    await conn.beginTransaction();
    const many = (sql, rows) => (rows.length ? conn.query(sql, [rows]) : null);

    await many("INSERT IGNORE INTO roles (codigo) VALUES ?", C.ROLES.map((r) => [r]));
    await many("INSERT IGNORE INTO canales_ingreso (codigo) VALUES ?", C.CANALES_INGRESO.map((r) => [r]));
    await many("INSERT IGNORE INTO canales_alerta (codigo) VALUES ?", C.CANALES_ALERTA.map((r) => [r]));
    await many("INSERT IGNORE INTO prioridades (codigo, orden) VALUES ?", C.PRIORIDADES);
    await many(
      "INSERT INTO tipos_documento (codigo, nombre) VALUES ? ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)",
      C.TIPOS_DOCUMENTO
    );
    await many("INSERT INTO estados (codigo, nombre) VALUES ? ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)", C.ESTADOS);
    await many("INSERT INTO areas (codigo, nombre) VALUES ? ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)", C.AREAS);
    await many(
      "INSERT INTO tipos_tramite (codigo, nombre) VALUES ? ON DUPLICATE KEY UPDATE nombre = VALUES(nombre)",
      C.TIPOS_TRAMITE.map(([c, n]) => [c, n])
    );
    await conn.query(
      "INSERT IGNORE INTO versiones_modelo (nombre, version, referencia_artefacto) VALUES (?, ?, ?)",
      [C.MODELO.nombre, C.MODELO.version, C.MODELO.referencia]
    );
    // Usuario técnico: actor de registros automáticos. Hash '!' = sin acceso por contraseña.
    await conn.query(
      "INSERT IGNORE INTO usuarios (correo, contrasena_hash, nombres, apellidos) VALUES (?, '!', ?, ?)",
      [C.SISTEMA.correo, C.SISTEMA.nombres, C.SISTEMA.apellidos]
    );
    await conn.query(
      `INSERT IGNORE INTO usuario_roles (usuario_id, rol_id)
       SELECT u.id, r.id FROM usuarios u JOIN roles r ON r.codigo = 'ADMIN' WHERE u.correo = ?`,
      [C.SISTEMA.correo]
    );

    // Administrador inicial (solo si se configura ADMIN_PASSWORD y no existe aún).
    if (process.env.ADMIN_PASSWORD) {
      if (process.env.ADMIN_PASSWORD.length < 8) throw new Error("ADMIN_PASSWORD debe tener al menos 8 caracteres");
      const correo = (process.env.ADMIN_EMAIL || "admin@muniyau.gob.pe").toLowerCase();
      const [r] = await conn.query(
        "INSERT IGNORE INTO usuarios (correo, contrasena_hash, nombres, apellidos) VALUES (?, ?, 'Administrador', '')",
        [correo, hashPassword(process.env.ADMIN_PASSWORD)]
      );
      await conn.query(
        `INSERT IGNORE INTO usuario_roles (usuario_id, rol_id)
         SELECT u.id, r.id FROM usuarios u JOIN roles r ON r.codigo = 'ADMIN' WHERE u.correo = ?`,
        [correo]
      );
      console.log(r.affectedRows ? `✓ Administrador creado: ${correo}` : `• Administrador ya existente: ${correo}`);
    } else {
      console.log("• ADMIN_PASSWORD no definido: no se creó administrador inicial");
    }

    const estados = await ids(conn, "estados");
    const areas = await ids(conn, "areas");
    const tipos = await ids(conn, "tipos_tramite");

    let publicadas = 0;
    for (const [codigo, , areaCodigo] of C.TIPOS_TRAMITE) {
      await conn.query("INSERT IGNORE INTO versiones_tramite (tipo_tramite_id, version) VALUES (?, 1)", [tipos[codigo]]);
      const [[v]] = await conn.query(
        "SELECT id, publicada_en FROM versiones_tramite WHERE tipo_tramite_id = ? AND version = 1 FOR UPDATE",
        [tipos[codigo]]
      );
      const etapas = C.ESTADOS.map(([e, nombre]) => [v.id, e, estados[e], areas[areaCodigo], nombre, C.ETAPAS_FINALES.includes(e)]);
      const transiciones = Object.entries(C.TRANSICIONES).flatMap(([o, ds]) => ds.map((d) => [v.id, o, d]));

      if (v.publicada_en) {
        // Versión publicada: inmutable. Sólo se verifica que coincida con catalogo.js;
        // un cambio de flujo debe publicarse como una versión nueva.
        await verificarPublicada(conn, codigo, v.id, etapas, transiciones);
        continue;
      }
      // Versión en borrador: se sincroniza por completo con catalogo.js.
      await conn.query("DELETE FROM transiciones WHERE version_tramite_id = ?", [v.id]);
      await conn.query("DELETE FROM etapas_iniciales WHERE version_tramite_id = ?", [v.id]);
      await many(
        `INSERT INTO etapas (version_tramite_id, codigo, estado_id, area_id, nombre, es_final) VALUES ?
         ON DUPLICATE KEY UPDATE estado_id = VALUES(estado_id), area_id = VALUES(area_id),
           nombre = VALUES(nombre), es_final = VALUES(es_final)`,
        etapas
      );
      await conn.query("INSERT INTO etapas_iniciales (version_tramite_id, etapa_codigo) VALUES (?, ?)", [
        v.id, C.ETAPA_INICIAL,
      ]);
      await many("INSERT INTO transiciones (version_tramite_id, origen_codigo, destino_codigo) VALUES ?", transiciones);
      {
        // Un segundo antes de "ahora" para satisfacer el trigger publicada_en <= CURRENT_TIMESTAMP.
        await conn.query("UPDATE versiones_tramite SET publicada_en = UTC_TIMESTAMP(6) - INTERVAL 1 SECOND WHERE id = ?", [v.id]);
        publicadas++;
      }
    }
    await conn.commit();

    const [[resumen]] = await conn.query(
      `SELECT (SELECT COUNT(*) FROM areas) areas, (SELECT COUNT(*) FROM estados) estados,
              (SELECT COUNT(*) FROM tipos_tramite) tipos, (SELECT COUNT(*) FROM transiciones) transiciones,
              (SELECT COUNT(*) FROM versiones_tramite WHERE publicada_en IS NOT NULL) versiones_publicadas`
    );
    console.log("✓ Catálogos sembrados:", resumen, `(nuevas publicaciones: ${publicadas})`);
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("✗ Error al sembrar catálogos:", err.message);
  process.exitCode = 1;
});
