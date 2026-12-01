import React from "react";
import { FileText, Clock, Timer, AlertTriangle, SearchCheck, Hourglass } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Stat from "../components/common/Stat";
import DataTable from "../components/common/DataTable";
import AreaChart from "../components/charts/AreaChart";
import { useAsync } from "../hooks/useAsync";
import { obtenerEstadisticas } from "../api/misc";
import { etiqueta } from "../utils/tramites";

const COLUMNAS_CUELLOS = [
  { titulo: "ÁREA", render: (a) => a.area },
  { titulo: "PENDIENTES", render: (a) => a.pendientes },
  {
    titulo: "VENCIDOS",
    render: (a) => <span className={a.vencidos ? "text-danger" : ""}>{a.vencidos}</span>
  }
];

// Indicadores de gestión calculados por el backend (GET /api/estadisticas).
function ReportesPage() {
  const { data, cargando, error, recargar } = useAsync(obtenerEstadisticas);
  const e = data || {};
  const porCategoria = Object.fromEntries(
    Object.entries(e.porCategoria || {}).map(([k, v]) => [etiqueta(k), v])
  );

  return (
    <>
      <PageHeader titulo="Reportes estadísticos" descripcion="Indicadores de gestión y cuellos de botella por área.">
        <button className="secondary-btn" onClick={recargar} disabled={cargando}>Actualizar</button>
      </PageHeader>

      {error && <div className="callout warn">{error}</div>}

      <div className="stats-grid">
        <Stat titulo="Total de trámites" valor={e.total} icono={<FileText />} cargando={cargando} />
        <Stat titulo="Pendientes" valor={e.pendientes} icono={<Clock />} cargando={cargando} />
        <Stat titulo="Vencidos" valor={e.vencidos} icono={<Timer />} cargando={cargando} tono="danger" />
        <Stat titulo="Críticos" valor={e.criticos} icono={<AlertTriangle />} cargando={cargando} tono="danger" />
        <Stat titulo="Requieren revisión" valor={e.requierenRevision} icono={<SearchCheck />} cargando={cargando} tono="warn" />
        <Stat titulo="Tiempo promedio" icono={<Hourglass />} cargando={cargando}
          valor={e.tiempoPromedioDias == null ? "—" : `${e.tiempoPromedioDias} días`} />
      </div>

      <div className="dashboard-grid">
        <div className="panel">
          <h3>Cuellos de botella</h3>
          <DataTable columnas={COLUMNAS_CUELLOS} filas={e.cuellosDeBotella || []} cargando={cargando}
            getKey={(a) => a.area} vacio="Sin trámites pendientes." />
        </div>
        <div className="panel">
          <h3>Trámites por categoría</h3>
          <AreaChart porArea={porCategoria} />
        </div>
      </div>
    </>
  );
}

export default ReportesPage;
