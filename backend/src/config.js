const crypto = require("crypto");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

if (!process.env.AUTH_SECRET) {
  console.warn("Advertencia: AUTH_SECRET no definido; se usa un secreto temporal (las sesiones se pierden al reiniciar).");
}

module.exports = {
  auth: {
    secret: process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex"),
    ttlHoras: Number(process.env.AUTH_TTL_HOURS || 8),
  },
  port: Number(process.env.PORT || 4000),
  mlServiceUrl: process.env.ML_SERVICE_URL || "http://127.0.0.1:8000",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  maxPdfMb: Number(process.env.MAX_PDF_MB || 10),
  apiperuToken: process.env.APIPERU_TOKEN?.trim(),
  db: {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    database: process.env.DB_NAME || "municipalidad_yau",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? "",
    connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || "Municipalidad Provincial de Yau <no-reply@muniyau.gob.pe>",
  },
};
