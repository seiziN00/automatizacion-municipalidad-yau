import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sesion } from "../api/client";
import * as authApi from "../api/auth";

const AuthContext = createContext(null);

// Sesión del personal: valida el token guardado al iniciar y expone login/logout.
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(Boolean(sesion.obtener()));
  const [expirada, setExpirada] = useState(false);

  const logout = useCallback(() => {
    sesion.borrar();
    setUsuario(null);
  }, []);

  useEffect(() => {
    sesion.alExpirar(() => {
      setExpirada(true);
      logout();
    });
    if (!sesion.obtener()) return;
    authApi.yo()
      .then(setUsuario)
      .catch(() => sesion.borrar())
      .finally(() => setVerificando(false));
  }, [logout]);

  const login = useCallback(async (correo, contrasena) => {
    const { token, usuario: u } = await authApi.login(correo, contrasena);
    sesion.guardar(token);
    setExpirada(false);
    setUsuario(u);
    return u;
  }, []);

  const valor = useMemo(() => ({
    usuario,
    verificando,
    expirada,
    esAdmin: Boolean(usuario?.roles?.includes("ADMIN")),
    login,
    logout
  }), [usuario, verificando, expirada, login, logout]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const nombreCompleto = (u) => [u?.nombres, u?.apellidos].filter(Boolean).join(" ") || u?.correo || "";
export const iniciales = (u) =>
  (nombreCompleto(u).split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("") || "?").toUpperCase();
