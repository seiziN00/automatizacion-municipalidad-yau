import React from "react";
import { Plus, FileText, Clock, CheckCircle, AlertTriangle, Timer, SearchCheck } from "lucide-react";
import Stat from "../components/common/Stat";
import EstadoChart from "../components/charts/EstadoChart";
import AreaChart from "../components/charts/AreaChart";
import TramitesTable from "../components/tramites/TramitesTable";

function DashboardPage({ tramites, estadisticas, cargando, onNuevoTramite, onVerTramites, onSeleccionar }) {
  const { total, pendientes, finalizados, prioridadAlta, vencidos, revision, porArea } = estadisticas;
  // La lista viene ordenada por urgencia: los primeros son los que requieren atención.
  const urgentes = tramites.filter((t) => !["finalizado", "rechazado"].includes(t.estadoCodigo)).slice(0, 5);

  return (
    <>
      <div className="welcome">
        <div>
          <h2>¡Bienvenido al sistema municipal!</h2>
          <p>Controla y administra los trámites de la Municipalidad Provincial de Yau.</p>
        </div>
        <button className="primary-btn" onClick={onNuevoTramite}>
          <Plus size={18} /> Nuevo trámite
        </button>
      </div>

      <div className="stats-grid">
        <Stat titulo="Total de trámites" valor={total} icono={<FileText />} cargando={cargando} />
        <Stat titulo="Pendientes" valor={pendientes} icono={<Clock />} cargando={cargando} />
        <Stat titulo="Finalizados" valor={finalizados} icono={<CheckCircle />} cargando={cargando} tono="ok" />
        <Stat titulo="Prioridad alta" valor={prioridadAlta} icono={<AlertTriangle />} cargando={cargando} tono="danger" />
        <Stat titulo="Plazo vencido" valor={vencidos} icono={<Timer />} cargando={cargando} tono="danger" />
        <Stat titulo="Requieren revisión" valor={revision} icono={<SearchCheck />} cargando={cargando} tono="warn" />
      </div>

      <div className="dashboard-grid">
        <div className="panel">
          <h3>Estado de los trámites</h3>
          <EstadoChart pendientes={pendientes} finalizados={finalizados} />
        </div>
        <div className="panel">
          <h3>Trámites por área</h3>
          <AreaChart porArea={porArea} />
        </div>
      </div>

      <div className="panel">
        <div className="panel-title">
          <h3>Requieren atención</h3>
          <button className="link" onClick={onVerTramites}>Ver todos →</button>
        </div>
        <TramitesTable
          tramites={urgentes}
          cargando={cargando}
          onSeleccionar={onSeleccionar}
          campos={["codigo", "ciudadano", "tramite", "prioridad", "estado"]}
          vacio="No hay trámites pendientes."
        />
      </div>
    </>
  );
}

export default DashboardPage;
