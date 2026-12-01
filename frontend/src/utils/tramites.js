import { CERRADOS, ESTADOS } from "../constants/tramites";

export const etiqueta = (s) =>
  (s || "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export const estaCerrado = (t) => CERRADOS.includes(t.estadoCodigo);

export const formatoFecha = (iso) =>
  iso ? new Date(iso).toLocaleDateString("es-PE") : "—";

export const formatoFechaHora = (iso) =>
  iso ? new Date(iso).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" }) : "—";

export const porcentaje = (v) => (v == null ? "—" : `${Math.round(v * 100)}%`);

// Adapta la respuesta de la API a los campos que muestra la interfaz.
export function aVista(t) {
  return {
    id: t.id,
    codigo: t.codigo,
    ciudadano: t.ciudadano?.nombre || "",
    dniMasked: t.ciudadano?.dni || "",
    tipo: etiqueta(t.categoria),
    categoria: t.categoria,
    area: t.areaDestino,
    fecha: formatoFecha(t.fechaRegistro),
    fechaRegistro: t.fechaRegistro,
    fechaLimite: t.fechaLimite,
    estadoCodigo: t.estado,
    estado: ESTADOS[t.estado] || t.estado,
    prioridad: t.prioridad?.nivel,
    puntaje: t.prioridad?.puntaje,
    confianza: t.confianza,
    revision: Boolean(t.requiereRevisionManual),
    vencido: t.vencido ?? (!CERRADOS.includes(t.estado) && Date.parse(t.fechaLimite) < Date.now())
  };
}

// Indicadores derivados de la lista de trámites.
export function calcularEstadisticas(tramites) {
  const pendientes = tramites.filter((t) => !estaCerrado(t)).length;
  const finalizados = tramites.length - pendientes;
  const abiertos = tramites.filter((t) => !estaCerrado(t));
  const prioridadAlta = abiertos.filter((t) => t.prioridad === "alta").length;
  const vencidos = abiertos.filter((t) => t.vencido).length;
  const revision = abiertos.filter((t) => t.revision).length;
  const porArea = tramites.reduce((acc, t) => {
    acc[t.area] = (acc[t.area] || 0) + 1;
    return acc;
  }, {});

  return { total: tramites.length, pendientes, finalizados, prioridadAlta, vencidos, revision, porArea };
}
