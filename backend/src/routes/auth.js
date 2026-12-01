const express = require("express");
const rateLimit = require("express-rate-limit");
const db = require("../db");
const usuarios = require("../repositories/usuarios");
const { verifyPassword, emitirToken } = require("../services/auth");
const { requireAuth, requireRole } = require("../middleware/auth");
const C = require("../catalogo");

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Freno a ataques de fuerza bruta: 10 intentos por IP cada 15 minutos.
const limiteLogin = rateLimit({ windowMs: 15 * 60_000, limit: 10, message: { error: "Demasiados intentos. Intente más tarde." } });

const publico = ({ contrasenaHash, ...u }) => u;

/** POST /api/auth/login  { correo, contrasena } → { token, usuario } */
router.post("/auth/login", limiteLogin, wrap(async (req, res) => {
  const { correo, contrasena } = req.body || {};
  const u = correo ? await usuarios.porCorreo(correo) : null;
  const valido = u && u.activo && u.correo !== C.SISTEMA.correo &&
    u.roles.some((r) => usuarios.ROLES_PERSONAL.includes(r)) &&
    verifyPassword(contrasena, u.contrasenaHash);
  if (!valido) {
    await db.audit("login_fallido", { correo: String(correo || "").slice(0, 254) });
    return res.status(401).json({ error: "Correo o contraseña incorrectos" });
  }
  await db.audit("login", { usuarioId: u.id });
  res.json({ token: emitirToken(u), usuario: publico(u) });
}));

router.get("/auth/me", requireAuth, (req, res) => res.json(req.usuario));

// ---- Administración de personal y áreas (solo ADMIN) ----
const admin = [requireAuth, requireRole("ADMIN")];

router.get("/usuarios", ...admin, wrap(async (_req, res) => res.json(await usuarios.listarPersonal())));

router.post("/usuarios", ...admin, wrap(async (req, res) => {
  res.status(201).json(await usuarios.crear(req.body || {}));
}));

router.patch("/usuarios/:id", ...admin, wrap(async (req, res) => {
  const id = Number(req.params.id);
  const datos = req.body || {};
  // Evita quedarse sin administradores activos (incluido el propio usuario).
  const objetivo = await usuarios.porId(id);
  if (!objetivo) return res.status(404).json({ error: "Usuario no encontrado" });
  const pierdeAdmin = objetivo.roles.includes("ADMIN") && objetivo.activo &&
    (datos.activo === false || (Array.isArray(datos.roles) && !datos.roles.includes("ADMIN")));
  if (pierdeAdmin && (await usuarios.contarAdminsActivos()) <= 1) {
    return res.status(409).json({ error: "Debe existir al menos un administrador activo" });
  }
  res.json(await usuarios.actualizar(id, datos));
}));

router.get("/areas", requireAuth, wrap(async (_req, res) => res.json(await usuarios.listarAreas())));

router.patch("/areas/:codigo", ...admin, wrap(async (req, res) => {
  res.json(await usuarios.actualizarArea(req.params.codigo, req.body || {}));
}));

module.exports = router;
