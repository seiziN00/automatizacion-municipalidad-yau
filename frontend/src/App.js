import React, { useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import "./App.css";

import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import Footer from "./components/layout/Footer";
import ErrorBanner from "./components/common/ErrorBanner";
import { RUTAS, tituloDeRuta } from "./components/layout/menu";
import { ToastProvider, useToast } from "./context/ToastContext";

import DashboardPage from "./pages/DashboardPage";
import TramitesPage from "./pages/TramitesPage";
import CiudadanosPage from "./pages/CiudadanosPage";
import MachineLearningPage from "./pages/MachineLearningPage";
import NotificacionesPage from "./pages/NotificacionesPage";
import ReportesPage from "./pages/ReportesPage";
import PlaceholderPage from "./pages/PlaceholderPage";
import ConsultaPage from "./pages/ConsultaPage";
import NotFoundPage from "./pages/NotFoundPage";

import { useTramites } from "./hooks/useTramites";
import { useNotificaciones } from "./hooks/useNotificaciones";
import { useRealtimeStaff } from "./hooks/useRealtime";
import { calcularEstadisticas } from "./utils/tramites";

// Panel administrativo (personal municipal).
function PanelAdmin() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();

  const tramites = useTramites();
  const notificaciones = useNotificaciones();
  const estadisticas = useMemo(() => calcularEstadisticas(tramites.tramites), [tramites.tramites]);

  // Eventos en vivo del backend: refrescan la lista y alertan casos críticos.
  const conectado = useRealtimeStaff({
    onActualizado: () => {
      tramites.recargar();
      notificaciones.recargar();
    },
    onCritico: (d) => {
      toast.error(`Trámite crítico ${d.codigo} (puntaje ${d.puntaje}) derivado a ${d.area}`);
      tramites.recargar();
    }
  });

  const verTramite = (t) => navigate(`${RUTAS.TRAMITES}/${t.id}`);

  const paginaTramites = (
    <TramitesPage
      tramites={tramites.tramites}
      cargando={tramites.cargando}
      onRegistrar={tramites.registrar}
      onCambiarEstado={tramites.cambiarEstado}
      onCorregir={tramites.corregir}
      onRecargar={tramites.recargar}
    />
  );

  return (
    <div className="app-container">
      <Sidebar abierto={menuAbierto} noLeidas={notificaciones.noLeidas} onCerrar={() => setMenuAbierto(false)} />

      <main className="main-content">
        <Topbar
          titulo={tituloDeRuta(pathname)}
          noLeidas={notificaciones.noLeidas}
          conectado={conectado}
          onAbrirMenu={() => setMenuAbierto(true)}
        />

        <div className="content">
          <ErrorBanner mensaje={tramites.error} onReintentar={tramites.recargar} />

          <Routes>
            <Route index element={
              <DashboardPage
                tramites={tramites.tramites}
                estadisticas={estadisticas}
                cargando={tramites.cargando}
                onNuevoTramite={() => navigate(`${RUTAS.TRAMITES}?nuevo=1`)}
                onVerTramites={() => navigate(RUTAS.TRAMITES)}
                onSeleccionar={verTramite}
              />
            } />
            <Route path="tramites" element={paginaTramites} />
            <Route path="tramites/:id" element={paginaTramites} />
            <Route path="ciudadanos" element={<CiudadanosPage tramites={tramites.tramites} cargando={tramites.cargando} />} />
            <Route path="machine-learning" element={<MachineLearningPage />} />
            <Route path="notificaciones" element={
              <NotificacionesPage
                notificaciones={notificaciones.notificaciones}
                cargando={notificaciones.cargando}
                error={notificaciones.error}
                onMarcarLeida={notificaciones.marcarLeida}
              />
            } />
            <Route path="reportes" element={<ReportesPage />} />
            <Route path="configuracion" element={
              <PlaceholderPage titulo="Configuración" mensaje="Módulo en desarrollo: usuarios, roles y áreas." />
            } />
            <Route path="inicio" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>

        <Footer />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          {/* Portal público: sin menú administrativo */}
          <Route path={RUTAS.CONSULTA} element={<ConsultaPage />} />
          <Route path="/*" element={<PanelAdmin />} />
        </Routes>
      </ToastProvider>
    </BrowserRouter>
  );
}
