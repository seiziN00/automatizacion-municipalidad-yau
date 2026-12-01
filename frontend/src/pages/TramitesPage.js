import React, { useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { RUTAS } from "../components/layout/menu";
import { Plus, RefreshCw, X, Download } from "lucide-react";
import { descargarCSV, COLUMNAS_TRAMITES_CSV } from "../utils/exportar";
import PageHeader from "../components/common/PageHeader";
import SearchBox from "../components/common/SearchBox";
import Drawer from "../components/common/Drawer";
import TramiteForm from "../components/tramites/TramiteForm";
import TramitesTable from "../components/tramites/TramitesTable";
import TramiteDetalle from "../components/tramites/TramiteDetalle";
import ClasificacionResultado from "../components/tramites/ClasificacionResultado";
import { ESTADOS } from "../constants/tramites";

const CLAVES_FILTRO = ["q", "estado", "prioridad", "area", "revision"];

function TramitesPage({ tramites, cargando, onRegistrar, onCambiarEstado, onCorregir, onRecargar }) {
  const navigate = useNavigate();
  const { id: seleccionado } = useParams();
  // Los filtros viven en la URL: se pueden compartir y sobreviven a la recarga.
  const [params, setParams] = useSearchParams();
  const [mostrarFormulario, setMostrarFormulario] = useState(params.get("nuevo") === "1");
  const [ultimoRegistro, setUltimoRegistro] = useState(null);

  const busqueda = params.get("q") || "";
  const filtros = {
    estado: params.get("estado") || "",
    prioridad: params.get("prioridad") || "",
    area: params.get("area") || "",
    soloRevision: params.get("revision") === "1"
  };

  const setParam = (clave, valor) => {
    const p = new URLSearchParams(params);
    if (valor) p.set(clave, valor); else p.delete(clave);
    p.delete("nuevo");
    setParams(p, { replace: true });
  };
  const setBusqueda = (v) => setParam("q", v);
  const limpiar = () => {
    const p = new URLSearchParams(params);
    CLAVES_FILTRO.forEach((k) => p.delete(k));
    setParams(p, { replace: true });
  };
  const abrir = (id) => navigate({ pathname: `${RUTAS.TRAMITES}/${id}`, search: params.toString() });
  const cerrar = () => navigate({ pathname: RUTAS.TRAMITES, search: params.toString() });

  const areas = useMemo(() => [...new Set(tramites.map((t) => t.area).filter(Boolean))].sort(), [tramites]);

  const filtrados = tramites.filter((t) =>
    `${t.codigo} ${t.ciudadano} ${t.tipo}`.toLowerCase().includes(busqueda.toLowerCase()) &&
    (!filtros.estado || t.estadoCodigo === filtros.estado) &&
    (!filtros.prioridad || t.prioridad === filtros.prioridad) &&
    (!filtros.area || t.area === filtros.area) &&
    (!filtros.soloRevision || t.revision)
  );

  const hayFiltros = busqueda || Object.values(filtros).some(Boolean);
  const filtro = (campo) => (e) => {
    const clave = campo === "soloRevision" ? "revision" : campo;
    setParam(clave, e.target.type === "checkbox" ? (e.target.checked ? "1" : "") : e.target.value);
  };

  const registrar = async (formulario, archivo) => {
    const data = await onRegistrar(formulario, archivo);
    setMostrarFormulario(false);
    setUltimoRegistro(data);
    return data;
  };

  return (
    <>
      <PageHeader titulo="Gestión de trámites" descripcion="Ordenados por vencimiento y prioridad. Haga clic en un trámite para ver el detalle.">
        <div className="row">
          <button className="secondary-btn icon-text" disabled={filtrados.length === 0}
            onClick={() => descargarCSV("tramites", COLUMNAS_TRAMITES_CSV, filtrados)}
            title="Exporta los trámites filtrados a CSV (Excel)">
            <Download size={16} /> Exportar
          </button>
          <button className="secondary-btn icon-text" onClick={onRecargar} disabled={cargando}>
            <RefreshCw size={16} className={cargando ? "spin" : ""} /> Actualizar
          </button>
          <button className="primary-btn" onClick={() => setMostrarFormulario((v) => !v)}>
            <Plus size={18} /> Nuevo trámite
          </button>
        </div>
      </PageHeader>

      {mostrarFormulario && (
        <TramiteForm onRegistrar={registrar} onCancelar={() => setMostrarFormulario(false)} />
      )}

      {ultimoRegistro && (
        <div className="dismissable">
          <ClasificacionResultado resultado={ultimoRegistro} titulo={`Trámite ${ultimoRegistro.codigo} registrado`} />
          <button className="icon-btn" aria-label="Ocultar" onClick={() => setUltimoRegistro(null)}><X size={18} /></button>
        </div>
      )}

      <div className="panel">
        <div className="toolbar">
          <SearchBox valor={busqueda} onCambiar={setBusqueda} placeholder="Buscar código, ciudadano o trámite..." />

          <select aria-label="Filtrar por estado" value={filtros.estado} onChange={filtro("estado")}>
            <option value="">Todos los estados</option>
            {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="Filtrar por prioridad" value={filtros.prioridad} onChange={filtro("prioridad")}>
            <option value="">Toda prioridad</option>
            <option value="alta">Alta</option>
            <option value="media">Media</option>
            <option value="baja">Baja</option>
          </select>
          <select aria-label="Filtrar por área" value={filtros.area} onChange={filtro("area")}>
            <option value="">Todas las áreas</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <label className="checkbox">
            <input type="checkbox" checked={filtros.soloRevision} onChange={filtro("soloRevision")} />
            Requieren revisión
          </label>
          {hayFiltros && (
            <button className="link" onClick={limpiar}>
              Limpiar
            </button>
          )}
        </div>

        <p className="muted small">{filtrados.length} de {tramites.length} trámites</p>

        <TramitesTable
          tramites={filtrados}
          cargando={cargando}
          onSeleccionar={(t) => abrir(t.id)}
          vacio={hayFiltros ? "Ningún trámite coincide con los filtros." : "No existen trámites registrados."}
        />
      </div>

      <Drawer abierto={Boolean(seleccionado)} titulo="Detalle del trámite" onCerrar={cerrar}>
        {seleccionado && (
          <TramiteDetalle id={seleccionado} onCambiarEstado={onCambiarEstado} onCorregir={onCorregir} />
        )}
      </Drawer>
    </>
  );
}

export default TramitesPage;
