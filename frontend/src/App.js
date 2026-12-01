import React, { useMemo, useState } from "react";
import "./App.css";

import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import Footer from "./components/layout/Footer";
import ErrorBanner from "./components/common/ErrorBanner";
import { PAGINAS } from "./components/layout/menu";
import { ToastProvider } from "./context/ToastContext";

import DashboardPage from "./pages/DashboardPage";
import TramitesPage from "./pages/TramitesPage";
import MachineLearningPage from "./pages/MachineLearningPage";
import NotificacionesPage from "./pages/NotificacionesPage";
import ReportesPage from "./pages/ReportesPage";
import PlaceholderPage from "./pages/PlaceholderPage";

import { useTramites } from "./hooks/useTramites";
import { useNotificaciones } from "./hooks/useNotificaciones";
import { calcularEstadisticas } from "./utils/tramites";

function App() {
  const [pagina, setPagina] = useState(PAGINAS.DASHBOARD);
  const [menuAbierto, setMenuAbierto] = useState(false);

  const tramites = useTramites();
  const notificaciones = useNotificaciones();
  const estadisticas = useMemo(() => calcularEstadisticas(tramites.tramites), [tramites.tramites]);

  const navegar = (nombre) => {
    setPagina(nombre);
    setMenuAbierto(false);
  };

  const renderPagina = () => {
    switch (pagina) {
      case PAGINAS.TRAMITES:
        return (
          <TramitesPage
            tramites={tramites.tramites}
            cargando={tramites.cargando}
            onRegistrar={tramites.registrar}
            onCambiarEstado={tramites.cambiarEstado}
            onCorregir={tramites.corregir}
            onRecargar={tramites.recargar}
          />
        );
      case PAGINAS.ML:
        return <MachineLearningPage />;
      case PAGINAS.NOTIFICACIONES:
        return (
          <NotificacionesPage
            notificaciones={notificaciones.notificaciones}
            cargando={notificaciones.cargando}
            error={notificaciones.error}
            onMarcarLeida={notificaciones.marcarLeida}
          />
        );
      case PAGINAS.REPORTES:
        return <ReportesPage />;
      case PAGINAS.CIUDADANOS:
        return (
          <PlaceholderPage
            titulo="Gestión de ciudadanos"
            mensaje="Módulo en desarrollo: historial de trámites por ciudadano y estado del consentimiento (Ley 29733)."
          />
        );
      case PAGINAS.CONFIGURACION:
        return (
          <PlaceholderPage
            titulo="Configuración"
            mensaje="Módulo en desarrollo: usuarios, roles y áreas."
          />
        );
      default:
        return (
          <DashboardPage
            tramites={tramites.tramites}
            estadisticas={estadisticas}
            cargando={tramites.cargando}
            onNuevoTramite={() => navegar(PAGINAS.TRAMITES)}
            onVerTramites={() => navegar(PAGINAS.TRAMITES)}
          />
        );
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        abierto={menuAbierto}
        paginaActual={pagina}
        noLeidas={notificaciones.noLeidas}
        onNavegar={navegar}
        onCerrar={() => setMenuAbierto(false)}
      />

      <main className="main-content">
        <Topbar
          titulo={pagina}
          noLeidas={notificaciones.noLeidas}
          onAbrirMenu={() => setMenuAbierto(true)}
          onVerNotificaciones={() => navegar(PAGINAS.NOTIFICACIONES)}
        />

        <div className="content">
          <ErrorBanner mensaje={tramites.error} onReintentar={tramites.recargar} />
          {renderPagina()}
        </div>

        <Footer />
      </main>
    </div>
  );
}

export default function AppConProveedores() {
  return (
    <ToastProvider>
      <App />
    </ToastProvider>
  );
}
