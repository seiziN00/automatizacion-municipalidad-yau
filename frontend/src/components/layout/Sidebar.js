import React from "react";
import { Building2, X } from "lucide-react";
import { MENU, PAGINAS } from "./menu";
import Avatar from "../common/Avatar";

function Sidebar({ abierto, paginaActual, noLeidas = 0, onNavegar, onCerrar }) {
  return (
    <>
      {abierto && <div className="mobile-overlay" onClick={onCerrar} />}

      <aside className={`sidebar ${abierto ? "open" : ""}`}>
        <div className="logo">
          <div className="logo-icon">
            <Building2 size={25} />
          </div>
          <div>
            <h2>MUNICIPALIDAD</h2>
            <span>PROVINCIAL DE YAU</span>
          </div>
          <button className="close-menu" aria-label="Cerrar menú" onClick={onCerrar}>
            <X />
          </button>
        </div>

        <p className="menu-title">MENÚ PRINCIPAL</p>

        <nav>
          {MENU.map(({ nombre, icono: Icon }) => (
            <button
              key={nombre}
              className={`menu-link ${paginaActual === nombre ? "active" : ""}`}
              aria-current={paginaActual === nombre ? "page" : undefined}
              onClick={() => onNavegar(nombre)}
            >
              <Icon size={19} />
              {nombre}
              {nombre === PAGINAS.NOTIFICACIONES && noLeidas > 0 && (
                <span className="badge-count inline">{noLeidas}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Avatar />
          <div>
            <strong>Administrador</strong>
            <small>Panel administrativo</small>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
