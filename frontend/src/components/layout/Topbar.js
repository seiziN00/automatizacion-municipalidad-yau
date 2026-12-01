import React from "react";
import { Link } from "react-router-dom";
import { Bell, Menu } from "lucide-react";
import Avatar from "../common/Avatar";
import { RUTAS } from "./menu";
import { useAuth, nombreCompleto, iniciales } from "../../context/AuthContext";

function Topbar({ titulo, noLeidas = 0, conectado, onAbrirMenu }) {
  const { usuario } = useAuth();
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Abrir menú" onClick={onAbrirMenu}>
        <Menu />
      </button>

      <div>
        <h1>{titulo}</h1>
        <p>
          Sistema Inteligente de Gestión Municipal
          <span className={`live ${conectado ? "on" : ""}`}
            title={conectado ? "Actualizaciones en tiempo real activas" : "Sin conexión en tiempo real"}>
            {conectado ? "En vivo" : "Sin conexión"}
          </span>
        </p>
      </div>

      <div className="top-profile">
        <Link to={RUTAS.NOTIFICACIONES} className="icon-btn bell"
          aria-label={`Notificaciones${noLeidas ? `: ${noLeidas} sin leer` : ""}`}>
          <Bell size={21} />
          {noLeidas > 0 && <span className="badge-count">{noLeidas > 99 ? "99+" : noLeidas}</span>}
        </Link>
        <Avatar iniciales={iniciales(usuario)} />
        <span>{nombreCompleto(usuario)}</span>
      </div>
    </header>
  );
}

export default Topbar;
