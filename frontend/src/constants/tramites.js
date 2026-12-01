// URL del backend Express (configurable con REACT_APP_API_URL en frontend/.env).
export const API_URL = process.env.REACT_APP_API_URL || "http://localhost:4000/api";

export const ESTADOS = {
  registrado: "Registrado",
  en_revision: "En revisión",
  observado: "Observado",
  aprobado: "Aprobado",
  rechazado: "Rechazado",
  finalizado: "Finalizado"
};

export const CERRADOS = ["finalizado", "rechazado"];

export const FORMULARIO_VACIO = {
  ciudadano: "",
  dni: "",
  correo: "",
  telefono: "",
  descripcion: "",
  consentimiento: false
};
