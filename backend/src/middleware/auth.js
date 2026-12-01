const { verificarToken } = require("../services/auth");
const usuarios = require("../repositories/usuarios");

const ROLES_PERSONAL = usuarios.ROLES_PERSONAL;

const extraer = (req) => {
  const h = req.headers.authorization || "";
  if (h.startsWith("Bearer ")) return h.slice(7);
  // Para enlaces directos (p. ej. abrir el PDF en otra pestaña).
  return typeof req.query.token === "string" ? req.query.token : null;
};

/** Exige un token válido de un usuario del personal activo; deja `req.usuario`. */
async function requireAuth(req, res, next) {
  try {
    const datos = verificarToken(extraer(req));
    if (!datos) return res.status(401).json({ error: "Sesión no válida o expirada" });
    const u = await usuarios.porId(datos.sub);
    if (!u || !u.activo || !u.roles.some((r) => ROLES_PERSONAL.includes(r))) {
      return res.status(401).json({ error: "Sesión no válida o expirada" });
    }
    req.usuario = u;
    next();
  } catch (err) {
    next(err);
  }
}

const requireRole = (...roles) => (req, res, next) =>
  req.usuario?.roles.some((r) => roles.includes(r))
    ? next()
    : res.status(403).json({ error: "No tiene permisos para esta acción" });

module.exports = { requireAuth, requireRole };
