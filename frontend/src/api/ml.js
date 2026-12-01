import { request } from "./client";

export const saludML = () => request("/ml/health");
export const categoriasML = () => request("/ml/categorias");
export const metricasML = () => request("/ml/metricas");
export const entrenarML = () => request("/ml/entrenar", { method: "POST" });

export function clasificarPrueba({ texto, archivo }) {
  const fd = new FormData();
  if (archivo) fd.append("archivo", archivo);
  else fd.append("texto", texto);
  return request("/ml/clasificar", { method: "POST", body: fd });
}
