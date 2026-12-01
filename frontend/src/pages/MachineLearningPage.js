import React, { useState } from "react";
import { BrainCircuit, RefreshCw, Activity } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import Stat from "../components/common/Stat";
import DataTable from "../components/common/DataTable";
import ClasificacionResultado from "../components/tramites/ClasificacionResultado";
import { useAsync } from "../hooks/useAsync";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { categoriasML, clasificarPrueba, entrenarML, metricasML, saludML } from "../api/ml";
import { etiqueta, porcentaje } from "../utils/tramites";

const COLUMNAS_CAT = [
  { titulo: "CATEGORÍA", render: (c) => etiqueta(c.id) },
  { titulo: "ÁREA", render: (c) => c.area },
  { titulo: "PLAZO (DÍAS)", render: (c) => c.plazo_dias }
];

function MachineLearningPage() {
  const toast = useToast();
  const { esAdmin } = useAuth();
  const salud = useAsync(saludML);
  const metricas = useAsync(metricasML);
  const categorias = useAsync(categoriasML);

  const [entrenando, setEntrenando] = useState(false);
  const [texto, setTexto] = useState("");
  const [archivo, setArchivo] = useState(null);
  const [probando, setProbando] = useState(false);
  const [resultado, setResultado] = useState(null);

  const online = salud.data?.status === "ok";
  const m = metricas.data || {};

  const entrenar = async () => {
    setEntrenando(true);
    try {
      const r = await entrenarML();
      metricas.setData({ ...m, ...r });
      toast.exito(`Modelo reentrenado. Precisión de categoría: ${porcentaje(r.accuracy_categoria)}`);
    } catch (e) {
      toast.error(`No se pudo reentrenar: ${e.message}`);
    } finally {
      setEntrenando(false);
    }
  };

  const probar = async (e) => {
    e.preventDefault();
    if (!archivo && texto.trim().length < 20) {
      toast.info("Ingrese al menos 20 caracteres o adjunte un PDF.");
      return;
    }
    setProbando(true);
    try {
      setResultado(await clasificarPrueba({ texto, archivo }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProbando(false);
    }
  };

  return (
    <>
      <PageHeader titulo="Inteligencia Artificial" descripcion="Clasificación automática de documentos y priorización (TF-IDF + scikit-learn).">
        {esAdmin && (
          <button className="primary-btn" onClick={entrenar} disabled={entrenando || !online}>
            <RefreshCw size={16} className={entrenando ? "spin" : ""} />
            {entrenando ? "Reentrenando..." : "Reentrenar modelo"}
          </button>
        )}
      </PageHeader>

      <div className="stats-grid">
        <Stat titulo="Servicio ML" icono={<Activity />} cargando={salud.cargando}
          tono={online ? "ok" : "danger"} valor={online ? "En línea" : "Sin conexión"} />
        <Stat titulo="Precisión categoría" icono={<BrainCircuit />} cargando={metricas.cargando}
          valor={porcentaje(m.accuracy_categoria)} />
        <Stat titulo="Precisión prioridad" icono={<BrainCircuit />} cargando={metricas.cargando}
          valor={porcentaje(m.accuracy_prioridad)} />
        <Stat titulo="Muestras de entrenamiento" icono={<BrainCircuit />} cargando={metricas.cargando}
          valor={m.muestras ?? "—"} />
      </div>

      {(salud.error || metricas.error) && (
        <div className="callout warn">
          No se pudo contactar al servicio ML: {salud.error || metricas.error}
        </div>
      )}

      <div className="dashboard-grid">
        <div className="panel">
          <h3>Probar clasificador</h3>
          <form className="stack" onSubmit={probar}>
            <label htmlFor="ml-texto" className="sr-only">Texto de prueba</label>
            <textarea id="ml-texto" rows={5} placeholder="Pegue el texto de una solicitud..."
              value={texto} onChange={(e) => setTexto(e.target.value)} disabled={Boolean(archivo)} />
            <label htmlFor="ml-archivo" className="small">…o adjunte un PDF</label>
            <input id="ml-archivo" type="file" accept="application/pdf"
              onChange={(e) => setArchivo(e.target.files[0] || null)} />
            <button className="primary-btn" disabled={probando || !online}>
              {probando ? "Clasificando..." : "Clasificar"}
            </button>
          </form>
          <p className="muted small">La prueba no registra ningún trámite.</p>
          {resultado && <ClasificacionResultado resultado={resultado} titulo="Resultado de la prueba" />}
        </div>

        <div className="panel">
          <h3>Categorías y áreas</h3>
          <DataTable columnas={COLUMNAS_CAT} filas={categorias.data || []} cargando={categorias.cargando}
            getKey={(c) => c.id} vacio="Sin categorías disponibles." />
        </div>
      </div>
    </>
  );
}

export default MachineLearningPage;
