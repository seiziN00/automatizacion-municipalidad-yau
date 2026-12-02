import React from "react";
import { AlertTriangle, CheckCircle } from "lucide-react";
import PriorityBadge from "../common/PriorityBadge";
import { etiqueta, porcentaje } from "../../utils/tramites";

// Muestra el resultado del clasificador ML (registro o prueba).
// Acepta tanto la forma del backend (camelCase) como la del servicio ML (snake_case).
function ClasificacionResultado({ resultado, titulo }) {
  if (!resultado) return null;

  const area = resultado.areaDestino || resultado.area_destino;
  const revision = resultado.requiereRevisionManual ?? resultado.requiere_revision_manual;
  const palabras = resultado.palabrasClave || resultado.palabras_clave || [];
  const motivos = resultado.prioridad?.motivos || [];

  return (
    <div className={`result-card ${revision ? "warn" : "ok"}`}>
      <div className="result-head">
        {revision ? <AlertTriangle size={20} /> : <CheckCircle size={20} />}
        <strong>{titulo || (revision ? "Clasificado — requiere revisión manual" : "Clasificación automática")}</strong>
      </div>

      <dl className="result-grid">
        {resultado.codigo && (<><dt>Código</dt><dd>{resultado.codigo}</dd></>)}
        <dt>Categoría</dt><dd>{etiqueta(resultado.categoria)}</dd>
        <dt>Área destino</dt><dd>{area}</dd>
        <dt>Confianza</dt><dd>{porcentaje(resultado.confianza)}</dd>
        {resultado.paginas != null && (<><dt>Páginas del PDF</dt><dd>{resultado.paginas}</dd></>)}
        {resultado.paginas_ocr != null && (<><dt>Páginas con OCR</dt><dd>{resultado.paginas_ocr}</dd></>)}
        <dt>Prioridad</dt>
        <dd><PriorityBadge nivel={resultado.prioridad?.nivel} puntaje={resultado.prioridad?.puntaje} /></dd>
      </dl>

      {motivos.length > 0 && (
        <ul className="result-list">
          {motivos.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}

      {palabras.length > 0 && (
        <div className="chips">
          {palabras.map((p) => <span key={p} className="chip">{p}</span>)}
        </div>
      )}
    </div>
  );
}

export default ClasificacionResultado;
