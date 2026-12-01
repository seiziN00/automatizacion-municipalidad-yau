import React from "react";
import { AlertTriangle, Eye } from "lucide-react";
import DataTable from "../common/DataTable";
import StatusBadge from "../common/StatusBadge";
import PriorityBadge from "../common/PriorityBadge";
import { porcentaje } from "../../utils/tramites";

const COLUMNAS = {
  codigo: {
    titulo: "CÓDIGO",
    render: (t) => (
      <span className="codigo">
        {t.codigo}
        {t.vencido && <span className="flag flag-danger" title="Plazo vencido">Vencido</span>}
      </span>
    )
  },
  ciudadano: { titulo: "CIUDADANO", render: (t) => t.ciudadano },
  tipo: { titulo: "TIPO", render: (t) => t.tipo },
  tramite: { titulo: "TRÁMITE", render: (t) => t.tipo },
  area: { titulo: "ÁREA", render: (t) => t.area },
  fecha: { titulo: "FECHA", render: (t) => t.fecha },
  prioridad: { titulo: "PRIORIDAD", render: (t) => <PriorityBadge nivel={t.prioridad} puntaje={t.puntaje} /> },
  confianza: {
    titulo: "CONFIANZA ML",
    render: (t) => (
      <span className={t.revision ? "text-warning" : ""}>
        {porcentaje(t.confianza)}
        {t.revision && <AlertTriangle size={13} className="inline-icon" aria-label="Requiere revisión manual" />}
      </span>
    )
  },
  estado: {
    titulo: "ESTADO",
    render: (t) => <StatusBadge codigo={t.estadoCodigo}>{t.estado}</StatusBadge>
  },
  acciones: { titulo: "", render: () => <Eye size={16} className="muted" aria-hidden="true" /> }
};

const COMPLETA = ["codigo", "ciudadano", "tipo", "area", "prioridad", "confianza", "fecha", "estado", "acciones"];

// Tabla de trámites; `campos` selecciona qué columnas mostrar.
function TramitesTable({ tramites, vacio, cargando, onSeleccionar, campos = COMPLETA }) {
  return (
    <DataTable
      columnas={campos.map((c) => COLUMNAS[c])}
      filas={tramites}
      vacio={vacio}
      cargando={cargando}
      onFilaClick={onSeleccionar}
      claseFila={(t) => (t.vencido ? "row-danger" : "")}
    />
  );
}

export default TramitesTable;
