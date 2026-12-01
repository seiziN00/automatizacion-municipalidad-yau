// Autenticación sin dependencias externas:
//  - Contraseñas con scrypt (salt aleatorio) en formato "scrypt$<salt>$<hash>".
//  - Token firmado con HMAC-SHA256: base64url(payload).base64url(firma), con expiración.
const crypto = require("crypto");
const { auth: cfg } = require("../config");

const KEYLEN = 64;
const b64url = (buf) => Buffer.from(buf).toString("base64url");

function hashPassword(plano) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(plano), salt, KEYLEN);
  return `scrypt$${b64url(salt)}$${b64url(hash)}`;
}

function verifyPassword(plano, almacenado) {
  const [alg, salt, hash] = String(almacenado || "").split("$");
  if (alg !== "scrypt" || !salt || !hash) return false; // '!' = cuenta sin acceso por contraseña
  const esperado = Buffer.from(hash, "base64url");
  const calculado = crypto.scryptSync(String(plano), Buffer.from(salt, "base64url"), esperado.length);
  return crypto.timingSafeEqual(esperado, calculado);
}

const firmar = (datos) => crypto.createHmac("sha256", cfg.secret).update(datos).digest();

function emitirToken(usuario) {
  const payload = b64url(JSON.stringify({
    sub: usuario.id,
    roles: usuario.roles,
    exp: Math.floor(Date.now() / 1000) + cfg.ttlHoras * 3600,
  }));
  return `${payload}.${b64url(firmar(payload))}`;
}

/** Devuelve el payload si la firma y la expiración son válidas; si no, null. */
function verificarToken(token) {
  const [payload, firma] = String(token || "").split(".");
  if (!payload || !firma) return null;
  const esperada = firmar(payload);
  const recibida = Buffer.from(firma, "base64url");
  if (recibida.length !== esperada.length || !crypto.timingSafeEqual(recibida, esperada)) return null;
  try {
    const datos = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return datos.exp > Date.now() / 1000 ? datos : null;
  } catch {
    return null;
  }
}

module.exports = { hashPassword, verifyPassword, emitirToken, verificarToken };
