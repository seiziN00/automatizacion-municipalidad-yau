import React, { useEffect, useState } from "react";
import { FileDown, AlertTriangle } from "lucide-react";
import { obtenerTramite, archivoTramiteUrl } from "../../api/tramites";
import { categoriasML } from "../../api/ml";
import { ESTADOS } from "../../constants/tramites";
import { useToast } from "../../context/ToastContext";
import { etiqueta, formatoFecha, formatoFechaHora, porcentaje } from "../../utils/tramites";
import StatusBadge from "../common/StatusBadge";
import PriorityBadge from "../common/PriorityBadge";
import Skeleton from "../common/Skeleton";

// Contenido del panel de detalle: datos, historial, cambio de estado y corrección ML.
function TramiteDetalle({ id, onCambiarEstado, onCorregir }) {
  const toast = useToast();
  const [t, setT] = useState(null);
  const [error, setError] = useState("");
  const [categorias, setCategorias] = useState([]);

  const [estado, setEstado] = useState("");
  const [comentario, setComentario] = useState("");
  const [categoria, setCategoria] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    setT(null);
    setError("");
    obtenerTramite(id)
      .then((d) => {
        if (!vivo) return;
        setT(d);
        setEstado(d.estado);
        setCategoria(d.categoria);
        setPrioridad(d.prioridad?.nivel || "media");
      })
      .catch((e) => vivo && setError(e.message));
    categoriasML().then((c) => vivo && setCategorias(c)).catch(() => {});
    return () => { vivo = false; };
  }, [id]);

  const ejecutar = async (accion, mensaje) => {
    setEnviando(true);
    try {
      const actualizado = await accion();
      setT((prev) => ({ ...prev, ...actualizado }));
      toast.exito(mensaje);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setEnviando(false);
    }
  };

  const guardarEstado = (e) => {
    e.preventDefault();
    ejecutar(async () => {
      const r = await onCambiarEstado(id, estado, comentario);
      setComentario("");
      return r;
    }, `Estado actualizado a "${ESTADOS[estado]}"`);
  };

  const guardarClasificacion = (e) => {
    e.preventDefault();
    ejecutar(() => onCorregir(id, categoria, prioridad),
      "Clasificación corregida. El modelo usará esta corrección al reentrenar.");
  };

  if (error) return <p className="field-error">{error}</p>;
  if (!t) {
    return (
      <div className="stack">
        <Skeleton alto={24} ancho="60%" />
        <Skeleton alto={80} />
        <Skeleton alto={120} />
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="detail-head">
        <h2>{t.codigo}</h2>
        <StatusBadge codigo={t.estado}>{ESTADOS[t.estado] || t.estado}</StatusBadge>
      </div>

      {t.requiereRevisionManual && (
        <div className="callout warn">
          <AlertTriangle size={18} />
          Baja confianza del clasificador ({porcentaje(t.confianza)}). Verifique la categoría.
        </div>
      )}

      <dl className="detail-grid">
        <dt>Ciudadano</dt><dd>{t.ciudadano?.nombre}</dd>
        <dt>DNI</dt><dd>{t.ciudadano?.dni}</dd>
        {t.ciudadano?.correo && (<><dt>Correo</dt><dd>{t.ciudadano.correo}</dd></>)}
        {t.ciudadano?.telefono && (<><dt>Teléfono</dt><dd>{t.ciudadano.telefono}</dd></>)}
        <dt>Categoría</dt><dd>{etiqueta(t.categoria)} <span className="muted">({porcentaje(t.confianza)})</span></dd>
        <dt>Área</dt><dd>{t.areaDestino}</dd>
        <dt>Prioridad</dt><dd><PriorityBadge nivel={t.prioridad?.nivel} puntaje={t.prioridad?.puntaje} /></dd>
        <dt>Registrado</dt><dd>{formatoFechaHora(t.fechaRegistro)}</dd>
        <dt>Fecha límite</dt><dd>{formatoFecha(t.fechaLimite)}</dd>
      </dl>

      {t.descripcion && (
        <section>
          <h4>Descripción</h4>
          <p className="description">{t.descripcion}</p>
        </section>
      )}

      {t.archivo && (
        <a className="secondary-btn link-btn" href={archivoTramiteUrl(t.id)} target="_blank" rel="noreferrer">
          <FileDown size={16} /> Ver PDF ({t.archivo.nombre})
        </a>
      )}

      {t.prioridad?.motivos?.length > 0 && (
        <section>
          <h4>Motivos de prioridad</h4>
          <ul className="result-list">
            {t.prioridad.motivos.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </section>
      )}

      <section>
        <h4>Historial</h4>
        <ol className="timeline">
          {(t.historial || []).map((h, i) => (
            <li key={i}>
              <StatusBadge codigo={h.estado}>{ESTADOS[h.estado] || h.estado}</StatusBadge>
              <span className="muted">{formatoFechaHora(h.fecha)}</span>
              {h.comentario && <p>{h.comentario}</p>}
            </li>
          ))}
        </ol>
      </section>

      <form className="panel-inset" onSubmit={guardarEstado}>
        <h4>Cambiar estado</h4>
        <label htmlFor="det-estado" className="sr-only">Nuevo estado</label>
        <select id="det-estado" value={estado} onChange={(e) => setEstado(e.target.value)}>
          {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <label htmlFor="det-comentario" className="sr-only">Comentario</label>
        <textarea id="det-comentario" rows={2} placeholder="Comentario visible para el ciudadano (opcional)"
          value={comentario} onChange={(e) => setComentario(e.target.value)} maxLength={1000} />
        <button className="primary-btn" disabled={enviando || estado === t.estado}>Actualizar estado</button>
      </form>

      <form className="panel-inset" onSubmit={guardarClasificacion}>
        <h4>Corregir clasificación</h4>
        <div className="row">
          <select aria-label="Categoría" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            {categorias.length === 0 && <option value={categoria}>{etiqueta(categoria)}</option>}
            {categorias.map((c) => <option key={c.id} value={c.id}>{etiqueta(c.id)} — {c.area}</option>)}
          </select>
          <select aria-label="Prioridad" value={prioridad} onChange={(e) => setPrioridad(e.target.value)}>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>
        </div>
        <button className="secondary-btn" disabled={enviando}>Guardar corrección</button>
      </form>
    </div>
  );
}

export default TramiteDetalle;
