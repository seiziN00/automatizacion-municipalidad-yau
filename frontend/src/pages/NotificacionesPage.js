import React from "react";
import { Mail, Globe, CheckCheck } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Skeleton from "../components/common/Skeleton";
import StatusBadge from "../components/common/StatusBadge";
import { useToast } from "../context/ToastContext";
import { ESTADOS } from "../constants/tramites";
import { formatoFechaHora } from "../utils/tramites";

function NotificacionesPage({ notificaciones, cargando, error, onMarcarLeida }) {
  const toast = useToast();

  const marcar = async (id) => {
    try {
      await onMarcarLeida(id);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader titulo="Centro de notificaciones" descripcion="Avisos enviados a los ciudadanos por cambios de estado." />

      {error && <div className="callout warn">{error}</div>}

      <div className="panel">
        {cargando && notificaciones.length === 0 ? (
          <div className="stack"><Skeleton alto={50} /><Skeleton alto={50} /><Skeleton alto={50} /></div>
        ) : notificaciones.length === 0 ? (
          <p className="empty">No hay notificaciones.</p>
        ) : (
          <ul className="notif-list">
            {notificaciones.map((n) => (
              <li key={n.id} className={n.leida ? "" : "unread"}>
                <div className="notif-main">
                  <div className="notif-head">
                    <strong>{n.codigo}</strong>
                    <StatusBadge codigo={n.estado}>{ESTADOS[n.estado] || n.estado}</StatusBadge>
                    <span className="muted small">{formatoFechaHora(n.fecha)}</span>
                  </div>
                  <p>{n.mensaje}</p>
                  <div className="notif-channels">
                    {n.canales?.includes("web") && <span title="Portal"><Globe size={14} /> Portal</span>}
                    {n.canales?.includes("email") && <span title="Correo"><Mail size={14} /> Correo</span>}
                  </div>
                </div>
                {!n.leida && (
                  <button className="link icon-text" onClick={() => marcar(n.id)}>
                    <CheckCheck size={16} /> Marcar leída
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export default NotificacionesPage;
