import React, { useState } from "react";
import { Navigate, useLocation, useNavigate, Link } from "react-router-dom";
import { Building2, LogIn, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { RUTAS } from "../components/layout/menu";

function LoginPage() {
  const { usuario, login, expirada } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.desde || "/";

  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [ver, setVer] = useState(false);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destino} replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    try {
      await login(correo, contrasena);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.status === 401 || err.status === 429
        ? err.message
        : "No se pudo conectar con el servidor. Intente nuevamente.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={enviar}>
        <div className="login-brand">
          <div className="logo-icon"><Building2 size={26} /></div>
          <div>
            <strong>Municipalidad Provincial de Yau</strong>
            <span>Sistema Inteligente de Gestión de Trámites</span>
          </div>
        </div>

        <h1>Iniciar sesión</h1>
        <p className="muted small">Acceso exclusivo para el personal municipal.</p>

        {expirada && !error && <div className="callout info">Su sesión expiró. Ingrese nuevamente.</div>}
        {error && <div className="callout danger" role="alert">{error}</div>}

        <label htmlFor="lg-correo">Correo institucional</label>
        <input id="lg-correo" type="email" required autoFocus autoComplete="username"
          value={correo} onChange={(e) => setCorreo(e.target.value)} />

        <label htmlFor="lg-pass">Contraseña</label>
        <div className="password-field">
          <input id="lg-pass" type={ver ? "text" : "password"} required autoComplete="current-password"
            value={contrasena} onChange={(e) => setContrasena(e.target.value)} />
          <button type="button" className="icon-btn" onClick={() => setVer((v) => !v)}
            aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}>
            {ver ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <button className="primary-btn" disabled={enviando}>
          <LogIn size={17} /> {enviando ? "Ingresando..." : "Ingresar"}
        </button>

        <Link className="link center" to={RUTAS.CONSULTA}>¿Es ciudadano? Consulte su trámite aquí</Link>
      </form>
    </div>
  );
}

export default LoginPage;
