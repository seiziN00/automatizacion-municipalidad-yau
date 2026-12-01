import React from "react";
import { Bell, Menu } from "lucide-react";
import Avatar from "../common/Avatar";

function Topbar({ titulo, noLeidas = 0, onAbrirMenu, onVerNotificaciones }) {
  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Abrir menú" onClick={onAbrirMenu}>
        <Menu />
      </button>

      <div>
        <h1>{titulo}</h1>
        <p>Sistema Inteligente de Gestión Municipal</p>
      </div>

      <div className="top-profile">
        <button className="icon-btn bell" onClick={onVerNotificaciones}
          aria-label={`Notificaciones${noLeidas ? `: ${noLeidas} sin leer` : ""}`}>
          <Bell size={21} />
          {noLeidas > 0 && <span className="badge-count">{noLeidas > 99 ? "99+" : noLeidas}</span>}
        </button>
        <Avatar />
        <span>Administrador</span>
      </div>
    </header>
  );
}

export default Topbar;
