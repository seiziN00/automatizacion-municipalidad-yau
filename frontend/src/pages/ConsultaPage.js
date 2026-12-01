import React, { useCallback, useState } from "react";
import { Building2, Search, Bell } from "lucide-react";
import { consultarTramite } from "../api/tramites";
import { useRealtimeCiudadano } from "../hooks/useRealtime";
import { ESTADOS } from "../constants/tramites";
import { etiqueta, formatoFecha, formatoFechaHora } from "../utils/tramites";
import StatusBadge from "../components/common/StatusBadge";

const PASOS = ["registrado", "en_revision", "aprobado", "finalizado"];

// Portal público (Ley 27806): el ciudadano consulta su trámite con código + DNI.
function ConsultaPage() {
  const [codigo, setCodigo] = useState("");
  const [dni, setDni] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState("");
  const [resultado, setResultado] = useState(null);
  const [credenciales, setCredenciales] = useState(null);
  const [aviso, setAviso] = useState("");

  const buscar = async (e) => {
    e?.preventDefault();
    setBuscando(true);
    setError("");
    try {
      const r = await consultarTramite(codigo.trim().toUpperCase(), dni);
      setResultado(r);
      setCredenciales({ codigo: r.codigo, dni });
    } catch (err) {
      setResultado(null);
      setCredenciales(null);
      setError(/no encontrado/i.test(err.message)
        ? "No encontramos un trámite con ese código y DNI. Verifique los datos."
        : "El servicio no está disponible en este momento. Intente más tarde.");
    } finally {
      setBuscando(false);
    }
  };

  // Al llegar una notificación en vivo, se refresca la consulta.
  const alNotificar = useCallback(async (n) => {
    setAviso(n.mensaje || "Su trámite fue actualizado.");
    if (credenciales) {
      try { setResultado(await consultarTramite(credenciales.codigo, credenciales.dni)); } catch { /* sin cambios */ }
    }
  }, [credenciales]);
  useRealtimeCiudadano(credenciales, alNotificar);

  const pasoActual = resultado ? PASOS.indexOf(resultado.estado) : -1;
  const terminalNegativo = resultado && ["rechazado", "observado"].includes(resultado.estado);

  return (
    <div className="public-page">
      <header className="public-header">
        <div className="logo-icon"><Building2 size={24} /></div>
        <div>
          <strong>Municipalidad Provincial de Yau</strong>
          <span>Consulta de trámites</span>
        </div>
      </header>

      <main className="public-main">
        <section className="panel">
          <h2>Consulte el estado de su trámite</h2>
          <p>Ingrese el código que recibió al registrar su solicitud y su DNI.</p>

          <form className="consulta-form" onSubmit={buscar}>
            <div>
              <label htmlFor="cq-codigo">Código del trámite</label>
              <input id="cq-codigo" required placeholder="Ej. TR-2026-000123" autoComplete="off"
                value={codigo} onChange={(e) => setCodigo(e.target.value)} />
            </div>
            <div>
              <label htmlFor="cq-dni">DNI</label>
              <input id="cq-dni" required inputMode="numeric" pattern="\d{8}" maxLength={8} title="8 dígitos"
                value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ""))} />
            </div>
            <button className="primary-btn" disabled={buscando}>
              <Search size={16} /> {buscando ? "Buscando..." : "Consultar"}
            </button>
          </form>

          {error && <div className="callout warn" role="alert">{error}</div>}
        </section>

        {aviso && (
          <div className="callout info" role="status">
            <Bell size={18} /> <div>{aviso}</div>
          </div>
        )}

        {resultado && (
          <section className="panel">
            <div className="detail-head">
              <h2>{resultado.codigo}</h2>
              <StatusBadge codigo={resultado.estado}>{ESTADOS[resultado.estado] || resultado.estado}</StatusBadge>
            </div>

            {!terminalNegativo && (
              <ol className="stepper" aria-label="Progreso del trámite">
                {PASOS.map((p, i) => (
                  <li key={p} className={i < pasoActual ? "done" : i === pasoActual ? "current" : ""}>
                    <span>{i + 1}</span>{ESTADOS[p]}
                  </li>
                ))}
              </ol>
            )}

            <dl className="detail-grid">
              <dt>Tipo de trámite</dt><dd>{etiqueta(resultado.categoria)}</dd>
              <dt>Área responsable</dt><dd>{resultado.areaDestino}</dd>
              <dt>Fecha de registro</dt><dd>{formatoFecha(resultado.fechaRegistro)}</dd>
              <dt>Fecha límite de atención</dt><dd>{formatoFecha(resultado.fechaLimite)}</dd>
            </dl>

            <h4 className="mt">Historial</h4>
            <ol className="timeline">
              {[...(resultado.historial || [])].reverse().map((h, i) => (
                <li key={i}>
                  <StatusBadge codigo={h.estado}>{ESTADOS[h.estado] || h.estado}</StatusBadge>
                  <span className="muted">{formatoFechaHora(h.fecha)}</span>
                  {h.comentario && <p>{h.comentario}</p>}
                </li>
              ))}
            </ol>
            <p className="muted small">Esta página se actualiza automáticamente si su trámite cambia de estado.</p>
          </section>
        )}
      </main>

      <footer>© 2026 Municipalidad Provincial de Yau · Ley 27806 de Transparencia y Acceso a la Información Pública</footer>
    </div>
  );
}

export default ConsultaPage;
