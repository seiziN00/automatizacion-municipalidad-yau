import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Redirige a /login si no hay sesión; `rol` restringe además por rol.
function RutaProtegida({ rol, children }) {
  const { usuario, verificando } = useAuth();
  const location = useLocation();

  if (verificando) return <div className="splash" aria-busy="true">Verificando sesión...</div>;
  if (!usuario) return <Navigate to="/login" replace state={{ desde: location.pathname + location.search }} />;
  if (rol && !usuario.roles.includes(rol)) {
    return (
      <div className="panel empty-state">
        <h2>403</h2>
        <p>No tiene permisos para ver esta sección.</p>
      </div>
    );
  }
  return children;
}

export default RutaProtegida;
