import React, { useMemo, useState } from "react";
import { Plus, RefreshCw, X } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import SearchBox from "../components/common/SearchBox";
import Drawer from "../components/common/Drawer";
import TramiteForm from "../components/tramites/TramiteForm";
import TramitesTable from "../components/tramites/TramitesTable";
import TramiteDetalle from "../components/tramites/TramiteDetalle";
import ClasificacionResultado from "../components/tramites/ClasificacionResultado";
import { ESTADOS } from "../constants/tramites";

const FILTROS_VACIOS = { estado: "", prioridad: "", area: "", soloRevision: false };

function TramitesPage({ tramites, cargando, onRegistrar, onCambiarEstado, onCorregir, onRecargar }) {
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [ultimoRegistro, setUltimoRegistro] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtros, setFiltros] = useState(FILTROS_VACIOS);

  const areas = useMemo(() => [...new Set(tramites.map((t) => t.area).filter(Boolean))].sort(), [tramites]);

  const filtrados = tramites.filter((t) =>
    `${t.codigo} ${t.ciudadano} ${t.tipo}`.toLowerCase().includes(busqueda.toLowerCase()) &&
    (!filtros.estado || t.estadoCodigo === filtros.estado) &&
    (!filtros.prioridad || t.prioridad === filtros.prioridad) &&
    (!filtros.area || t.area === filtros.area) &&
    (!filtros.soloRevision || t.revision)
  );

  const hayFiltros = busqueda || Object.entries(filtros).some(([, v]) => v);
  const filtro = (campo) => (e) =>
    setFiltros((f) => ({ ...f, [campo]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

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
            <button className="link" onClick={() => { setFiltros(FILTROS_VACIOS); setBusqueda(""); }}>
              Limpiar
            </button>
          )}
        </div>

        <p className="muted small">{filtrados.length} de {tramites.length} trámites</p>

        <TramitesTable
          tramites={filtrados}
          cargando={cargando}
          onSeleccionar={(t) => setSeleccionado(t.id)}
          vacio={hayFiltros ? "Ningún trámite coincide con los filtros." : "No existen trámites registrados."}
        />
      </div>

      <Drawer abierto={Boolean(seleccionado)} titulo="Detalle del trámite" onCerrar={() => setSeleccionado(null)}>
        {seleccionado && (
          <TramiteDetalle id={seleccionado} onCambiarEstado={onCambiarEstado} onCorregir={onCorregir} />
        )}
      </Drawer>
    </>
  );
}

export default TramitesPage;
