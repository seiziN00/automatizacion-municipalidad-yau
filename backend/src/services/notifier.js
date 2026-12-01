// Sistema de alertas: notifica en tiempo real (Socket.IO) y por correo (SMTP opcional).
// La alerta y sus entregas se insertan en la MISMA transacción que el movimiento
// (repositories/tramites.js). Este módulo se ejecuta después del commit:
// reserva cada entrega pendiente, la envía y registra el resultado.
const nodemailer = require("nodemailer");
const { smtp } = require("../config");
const tramites = require("../repositories/tramites");
const notificaciones = require("../repositories/notificaciones");
const { verificarToken } = require("./auth");

let io = null;
const transporter = smtp.host
  ? nodemailer.createTransport({ host: smtp.host, port: smtp.port, auth: { user: smtp.user, pass: smtp.pass } })
  : null;

function init(socketServer) {
  io = socketServer;
  io.on("connection", (socket) => {
    // Ciudadano se suscribe a su trámite con código y DNI (no se expone a otros).
    socket.on("suscribir", async ({ codigo, dni } = {}) => {
      try {
        const t = codigo && dni ? await tramites.porCodigoYDni(String(codigo), String(dni)) : null;
        if (t) socket.join(`tramite:${t.codigo}`);
        socket.emit("suscripcion", { ok: Boolean(t), codigo });
      } catch (err) {
        console.error("Error en suscripción:", err.message);
        socket.emit("suscripcion", { ok: false, codigo });
      }
    });
    // Sala del personal: requiere un token válido (mismo que la API REST).
    socket.on("suscribir_staff", ({ token } = {}) => {
      const ok = Boolean(verificarToken(token));
      if (ok) socket.join("staff");
      socket.emit("suscripcion_staff", { ok });
    });
  });
}

async function entregar(movimientoId, canal, enviar) {
  const token = await notificaciones.reservarEntrega(movimientoId, canal);
  if (!token) return false;
  try {
    await enviar();
    await notificaciones.cerrarEntrega(movimientoId, canal, token);
    return true;
  } catch (err) {
    console.error(`Error en entrega ${canal}:`, err.message);
    await notificaciones.cerrarEntrega(movimientoId, canal, token, err.code || err.message);
    return false;
  }
}

/**
 * Despacha la alerta del movimiento (post-commit). Devuelve la notificación
 * con la forma de siempre o null si el movimiento no generó alerta.
 * Los fallos de envío no revierten el cambio ya confirmado.
 */
async function notify(tramite, movimientoId) {
  if (!movimientoId) return null;
  const n = await notificaciones.porMovimiento(movimientoId);
  if (!n) return null;

  await entregar(movimientoId, "PORTAL_TIEMPO_REAL", async () => {
    if (io) {
      io.to(`tramite:${tramite.codigo}`).emit("notificacion", n);
      io.to("staff").emit("tramite_actualizado", { id: tramite.id, codigo: tramite.codigo, estado: tramite.estado });
    }
  });

  if (tramite.ciudadano.correo) {
    if (transporter) {
      const ok = await entregar(movimientoId, "CORREO", () =>
        transporter.sendMail({
          from: smtp.from,
          to: tramite.ciudadano.correo,
          subject: `Trámite ${tramite.codigo}: ${tramite.estado}`,
          text: n.mensaje,
        })
      );
      if (ok) n.canales.push("email");
    }
    // Sin SMTP la entrega queda PENDIENTE en la cola para un trabajador futuro.
  }
  return n;
}

function alertStaff(evento, data) {
  if (io) io.to("staff").emit(evento, data);
}

module.exports = { init, notify, alertStaff };
