const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const db = require("../db");
const repo = require("../repositories/tramites");
const notificaciones = require("../repositories/notificaciones");
const { ESTADOS_API } = require("../catalogo");
const ml = require("../services/mlClient");
const notifier = require("../services/notifier");
const { buscarDni } = require("../services/dniClient");
const { maxPdfMb } = require("../config");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// Todo el recurso es del personal, salvo la consulta pública del ciudadano.
router.use((req, res, next) => (req.path === "/consulta" ? next() : requireAuth(req, res, next)));

const UPLOAD_DIR = path.join(__dirname, "..", "..", "uploads");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxPdfMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    file.mimetype === "application/pdf" ? cb(null, true) : cb(Object.assign(new Error("Solo se aceptan PDF"), { status: 400 })),
});

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post("/buscar-dni", rateLimit({
  windowMs: 60_000,
  limit: 10,
  keyGenerator: (req) => String(req.usuario.id),
  message: { error: "Demasiadas consultas de DNI. Intente nuevamente en un minuto." },
}), wrap(async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(await buscarDni(req.body?.dni));
}));

// Datos personales mínimos en vistas de listado (minimización - Ley 29733)
function vistaListado(t) {
  return {
    ...t,
    expedienteId: undefined,
    ciudadano: { nombre: t.ciudadano.nombre, dni: `****${t.ciudadano.dni.slice(-4)}` },
    archivo: t.archivo ? { nombre: t.archivo.nombre, paginas: t.archivo.paginas } : null,
  };
}

function validarCiudadano(body) {
  const { nombre, dni, correo, telefono } = body;
  if (!nombre || !/^\d{8}$/.test(dni || "")) {
    throw Object.assign(new Error("Nombre y DNI (8 dígitos) son obligatorios"), { status: 400 });
  }
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw Object.assign(new Error("Correo inválido"), { status: 400 });
  }
  if (body.consentimiento !== "true" && body.consentimiento !== true) {
    throw Object.assign(new Error("Se requiere el consentimiento para el tratamiento de datos personales"), { status: 400 });
  }
  return { nombre: String(nombre).trim(), dni, correo: correo || null, telefono: telefono || null };
}

// Respuesta completa: igual que antes, sin el id interno de BD.
const vistaDetalle = ({ expedienteId, ...t }) => t;

/** POST /api/tramites  (multipart: archivo PDF + datos del ciudadano) */
router.post(
  "/",
  upload.single("archivo"),
  wrap(async (req, res) => {
    const ciudadano = validarCiudadano(req.body);
    if (!req.file && !req.body.descripcion) {
      return res.status(400).json({ error: "Adjunte un PDF o ingrese una descripción" });
    }

    const clasificacion = req.file
      ? await ml.classifyPdf(req.file.buffer, req.file.originalname)
      : await ml.classifyText(req.body.descripcion);

    const id = crypto.randomUUID();
    let archivo = null;
    let rutaArchivo = null;
    if (req.file) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      const fileName = `${id}.pdf`;
      rutaArchivo = path.join(UPLOAD_DIR, fileName);
      fs.writeFileSync(rutaArchivo, req.file.buffer);
      archivo = {
        nombre: req.file.originalname,
        ruta: fileName,
        bytes: req.file.size,
        sha256: crypto.createHash("sha256").update(req.file.buffer).digest(),
      };
    }

    let resultado;
    try {
      resultado = await repo.crear({
        uuid: id,
        ciudadano,
        descripcion: req.body.descripcion || clasificacion.extracto || "",
        clasificacion,
        archivo,
      });
    } catch (err) {
      // La transacción se revirtió: no dejar el PDF huérfano.
      if (rutaArchivo) fs.rmSync(rutaArchivo, { force: true });
      throw err;
    }
    const { tramite, movimientoId } = resultado;

    await notifier.notify(tramite, movimientoId).catch((err) => console.error("Error notificando:", err.message));
    if (tramite.prioridad.nivel === "alta") {
      notifier.alertStaff("tramite_critico", { id, codigo: tramite.codigo, area: tramite.areaDestino, puntaje: tramite.prioridad.puntaje });
    }

    res.status(201).json(vistaDetalle(tramite));
  })
);

/** GET /api/tramites?estado=&categoria=&prioridad=&q=  — ordenados por prioridad */
router.get(
  "/",
  wrap(async (req, res) => {
    const { estado, categoria, prioridad, area, q } = req.query;
    const list = await repo.buscar({ estado, categoria, prioridad, area, q });
    const ahora = Date.now();
    const sorted = list
      .map((t) => ({ ...t, vencido: !["finalizado", "rechazado"].includes(t.estado) && Date.parse(t.fechaLimite) < ahora }))
      .sort((a, b) => b.vencido - a.vencido || b.prioridad.puntaje - a.prioridad.puntaje || a.fechaRegistro.localeCompare(b.fechaRegistro));
    res.json(sorted.map(vistaListado));
  })
);

/** GET /api/tramites/consulta?codigo=&dni=  — consulta pública del ciudadano */
router.get(
  "/consulta",
  wrap(async (req, res) => {
    const { codigo, dni } = req.query;
    const t = codigo && dni ? await repo.porCodigoYDni(String(codigo), String(dni)) : null;
    if (!t) return res.status(404).json({ error: "Trámite no encontrado" });
    const notifs = await notificaciones.listar({ tramiteId: t.id });
    res.json({
      codigo: t.codigo, estado: t.estado, categoria: t.categoria, areaDestino: t.areaDestino,
      fechaRegistro: t.fechaRegistro, fechaLimite: t.fechaLimite, historial: t.historial,
      notificaciones: notifs.reverse(),
    });
  })
);

router.get(
  "/:id",
  wrap(async (req, res) => {
    const t = await repo.porId(req.params.id);
    if (!t) return res.status(404).json({ error: "Trámite no encontrado" });
    res.json(vistaDetalle(t));
  })
);

router.get(
  "/:id/archivo",
  wrap(async (req, res) => {
    const t = await repo.porId(req.params.id);
    if (!t?.archivo) return res.status(404).json({ error: "Archivo no encontrado" });
    await db.audit("ver_archivo", { expedienteId: t.expedienteId, tramiteId: t.id, usuarioId: req.usuario.id });
    res.sendFile(path.join(UPLOAD_DIR, path.basename(t.archivo.ruta)));
  })
);

/** PATCH /api/tramites/:id/estado  { estado, comentario } */
router.patch(
  "/:id/estado",
  wrap(async (req, res) => {
    const { estado, comentario = "" } = req.body || {};
    if (!ESTADOS_API.includes(estado)) {
      return res.status(400).json({ error: `Estado inválido. Use: ${ESTADOS_API.join(", ")}` });
    }
    const { tramite, movimientoId } = await repo.cambiarEstado(req.params.id, estado, String(comentario).slice(0, 1000), req.usuario.id);
    const notificacion = await notifier
      .notify(tramite, movimientoId)
      .catch((err) => (console.error("Error notificando:", err.message), null));
    res.json({ tramite: vistaDetalle(tramite), notificacion });
  })
);

/** PATCH /api/tramites/:id/clasificacion  — corrección manual (retroalimenta el modelo) */
router.patch(
  "/:id/clasificacion",
  wrap(async (req, res) => {
    const { categoria, prioridad } = req.body || {};
    const t = await repo.porId(req.params.id);
    if (!t) return res.status(404).json({ error: "Trámite no encontrado" });
    if (prioridad && !["alta", "media", "baja"].includes(prioridad)) {
      return res.status(400).json({ error: "Prioridad inválida. Use: alta, media, baja" });
    }
    const cats = await ml.categories();
    const cat = cats.find((c) => c.id === categoria);
    if (!cat) return res.status(400).json({ error: "Categoría inválida" });

    await ml.feedback({ texto: t.descripcion, categoria, prioridad: prioridad || t.prioridad.nivel });
    const actualizado = await repo.corregirClasificacion(t.id, { categoria, area: cat.area, prioridad, revisorId: req.usuario.id });
    res.json(vistaDetalle(actualizado));
  })
);

module.exports = router;

