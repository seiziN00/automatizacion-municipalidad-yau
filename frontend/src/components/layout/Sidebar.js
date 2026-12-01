import React from "react";
import { NavLink } from "react-router-dom";
import { Building2, X, Search } from "lucide-react";
import { MENU, RUTAS } from "./menu";
import Avatar from "../common/Avatar";

function Sidebar({ abierto, noLeidas = 0, onCerrar }) {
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
          {MENU.map(({ nombre, ruta, icono: Icon }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end={ruta === RUTAS.DASHBOARD}
              className={({ isActive }) => `menu-link ${isActive ? "active" : ""}`}
              onClick={onCerrar}
            >
              <Icon size={19} />
              {nombre}
              {ruta === RUTAS.NOTIFICACIONES && noLeidas > 0 && (
                <span className="badge-count inline">{noLeidas}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <a className="menu-link portal-link" href={RUTAS.CONSULTA} target="_blank" rel="noreferrer">
          <Search size={19} /> Portal de consulta ciudadana
        </a>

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
