import { request } from "./client";

export const listarNotificaciones = () => request("/notificaciones");
export const marcarLeida = (id) => request(`/notificaciones/${id}/leida`, { method: "PATCH" });
export const obtenerEstadisticas = () => request("/estadisticas");
export const saludAPI = () => request("/health");
