import { API_URL } from "../constants/tramites";

// Cliente HTTP común: JSON por defecto, FormData tal cual, errores normalizados.
export async function request(path, { body, ...options } = {}) {
  const init = { ...options };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers = { "Content-Type": "application/json", ...options.headers };
  }

  const r = await fetch(`${API_URL}${path}`, init);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || data.detail || `Error ${r.status}`);
  return data;
}

export const urlArchivo = (path) => `${API_URL}${path}`;
