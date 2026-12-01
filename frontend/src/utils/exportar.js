// Exportación de datos tabulares a CSV (compatible con Excel: BOM UTF-8 y separador ';').

const escapar = (v) => {
  const s = v == null ? "" : String(v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/**
 * columnas: [{ titulo, valor: (fila) => any }]
 */
export function aCSV(columnas, filas) {
  const cabecera = columnas.map((c) => escapar(c.titulo)).join(";");
  const cuerpo = filas.map((f) => columnas.map((c) => escapar(c.valor(f))).join(";"));
  return [cabecera, ...cuerpo].join("\r\n");
}

export function descargarCSV(nombre, columnas, filas) {
  const blob = new Blob(["\uFEFF" + aCSV(columnas, filas)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const COLUMNAS_TRAMITES_CSV = [
  { titulo: "Código", valor: (t) => t.codigo },
  { titulo: "Ciudadano", valor: (t) => t.ciudadano },
  { titulo: "DNI", valor: (t) => t.dniMasked },
  { titulo: "Tipo", valor: (t) => t.tipo },
  { titulo: "Área", valor: (t) => t.area },
  { titulo: "Prioridad", valor: (t) => t.prioridad },
  { titulo: "Puntaje", valor: (t) => t.puntaje },
  { titulo: "Confianza ML", valor: (t) => (t.confianza == null ? "" : Math.round(t.confianza * 100) + "%") },
  { titulo: "Revisión manual", valor: (t) => (t.revision ? "Sí" : "No") },
  { titulo: "Estado", valor: (t) => t.estado },
  { titulo: "Fecha registro", valor: (t) => t.fecha },
  { titulo: "Fecha límite", valor: (t) => (t.fechaLimite ? new Date(t.fechaLimite).toLocaleDateString("es-PE") : "") },
  { titulo: "Vencido", valor: (t) => (t.vencido ? "Sí" : "No") }
];
