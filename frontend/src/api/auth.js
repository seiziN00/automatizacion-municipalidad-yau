import { request } from "./client";

export const login = (correo, contrasena) =>
  request("/auth/login", { method: "POST", body: { correo, contrasena } });

export const yo = () => request("/auth/me");

// ---- Administración (rol ADMIN) ----
export const listarUsuarios = () => request("/usuarios");
export const crearUsuario = (datos) => request("/usuarios", { method: "POST", body: datos });
export const actualizarUsuario = (id, datos) => request(`/usuarios/${id}`, { method: "PATCH", body: datos });
export const listarAreas = () => request("/areas");
export const actualizarArea = (codigo, datos) => request(`/areas/${codigo}`, { method: "PATCH", body: datos });
