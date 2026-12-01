const http = require("http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { Server } = require("socket.io");
const config = require("./config");
const notifier = require("./services/notifier");
const db = require("./db");

const app = express();
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120 }));

app.get("/api/health", async (_req, res) => {
  try {
    await db.ping();
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    res.status(503).json({ status: "degraded", db: err.message });
  }
});
app.use("/api", require("./routes/auth"));
app.use("/api/tramites", require("./routes/tramites"));
app.use("/api", require("./routes/misc"));

app.use((_req, res) => res.status(404).json({ error: "Ruta no encontrada" }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  let status = err.status || (err.code === "LIMIT_FILE_SIZE" ? 413 : 500);
  let message = err.message || "Error interno";
  // Errores de MySQL: no exponer SQL; distinguir caída de BD y reglas de triggers.
  if (err.sqlState || err.code === "ECONNREFUSED" || err.code === "PROTOCOL_CONNECTION_LOST") {
    console.error(err);
    if (err.sqlState === "45000") (status = 409), (message = err.sqlMessage);
    else if (err.code === "ER_DUP_ENTRY") (status = 409), (message = "Registro duplicado");
    else (status = 503), (message = "Base de datos no disponible");
  } else if (status >= 500) console.error(err);
  res.status(status).json({ error: message });
});

const server = http.createServer(app);
notifier.init(new Server(server, { cors: { origin: config.corsOrigin } }));

if (require.main === module) {
  db.ping()
    .then(() => console.log(`MySQL conectado: ${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`))
    .catch((err) => console.error(`Advertencia MySQL: ${err.message}`));
  server.listen(config.port, () => console.log(`Backend escuchando en http://localhost:${config.port}`));
  const shutdown = () => server.close(() => db.close().finally(() => process.exit(0)));
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

module.exports = { app, server };
