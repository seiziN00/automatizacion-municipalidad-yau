import { API_URL } from "../constants/tramites";

// ---- Sesión: token en sessionStorage (se borra al cerrar el navegador) ----
const CLAVE = "muniyau.token";
let alExpirar = null;

export const sesion = {
  obtener: () => sessionStorage.getItem(CLAVE),
  guardar: (t) => sessionStorage.setItem(CLAVE, t),
  borrar: () => sessionStorage.removeItem(CLAVE),
  // AuthContext registra aquí qué hacer ante un 401 (cerrar sesión).
  alExpirar: (fn) => { alExpirar = fn; }
};

// Cliente HTTP común: JSON por defecto, FormData tal cual, token y errores normalizados.
export async function request(path, { body, ...options } = {}) {
  const headers = { ...options.headers };
  const token = sesion.obtener();
  if (token) headers.Authorization = `Bearer ${token}`;

  const init = { ...options, headers };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }

  const r = await fetch(`${API_URL}${path}`, init);
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && token && alExpirar) alExpirar();
  if (!r.ok) {
    const err = new Error(data.error || data.detail || `Error ${r.status}`);
    err.status = r.status;
    throw err;
  }
  return data;
}

// Enlaces abiertos en otra pestaña no envían cabeceras: el token va en la URL.
export const urlArchivo = (path) => {
  const token = sesion.obtener();
  return `${API_URL}${path}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
};
