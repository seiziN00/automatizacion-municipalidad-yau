import { request, urlArchivo } from "./client";

export const listarTramites = () => request("/tramites");

export const buscarDni = (dni) => request("/tramites/buscar-dni", { method: "POST", body: { dni } });

// Consulta pública del ciudadano (no requiere sesión).
export const consultarTramite = (codigo, dni) =>
  request(`/tramites/consulta?${new URLSearchParams({ codigo, dni })}`);

export const obtenerTramite = (id) => request(`/tramites/${id}`);

export const archivoTramiteUrl = (id) => urlArchivo(`/tramites/${id}/archivo`);

export const cambiarEstado = (id, estado, comentario) =>
  request(`/tramites/${id}/estado`, { method: "PATCH", body: { estado, comentario } });

export const corregirClasificacion = (id, categoria, prioridad) =>
  request(`/tramites/${id}/clasificacion`, { method: "PATCH", body: { categoria, prioridad } });

// multipart/form-data con los campos que espera POST /api/tramites.
export function registrarTramite(formulario, archivo) {
  const fd = new FormData();
  fd.append("nombre", formulario.ciudadano);
  fd.append("dni", formulario.dni);
  if (formulario.correo) fd.append("correo", formulario.correo);
  if (formulario.telefono) fd.append("telefono", formulario.telefono);
  if (formulario.descripcion) fd.append("descripcion", formulario.descripcion);
  fd.append("consentimiento", String(formulario.consentimiento));
  if (archivo) fd.append("archivo", archivo);

  return request("/tramites", { method: "POST", body: fd });
}
