import React from "react";
import { NavLink } from "react-router-dom";
import { Building2, X, Search, LogOut } from "lucide-react";
import { menuPara, RUTAS } from "./menu";
import Avatar from "../common/Avatar";
import { useAuth, nombreCompleto, iniciales } from "../../context/AuthContext";

const ROL_LEGIBLE = { ADMIN: "Administrador", OPERADOR: "Operador" };

function Sidebar({ abierto, noLeidas = 0, onCerrar }) {
  const { usuario, logout } = useAuth();
  const rol = usuario?.roles?.includes("ADMIN") ? "ADMIN" : "OPERADOR";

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
          {menuPara(usuario).map(({ nombre, ruta, icono: Icon }) => (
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
          <Avatar iniciales={iniciales(usuario)} />
          <div className="sidebar-user">
            <strong title={usuario?.correo}>{nombreCompleto(usuario)}</strong>
            <small>{ROL_LEGIBLE[rol]}</small>
          </div>
          <button className="icon-btn logout" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión">
            <LogOut size={18} />
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
