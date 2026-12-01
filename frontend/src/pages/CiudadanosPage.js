import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import SearchBox from "../components/common/SearchBox";
import DataTable from "../components/common/DataTable";
import StatusBadge from "../components/common/StatusBadge";
import { RUTAS } from "../components/layout/menu";
import { estaCerrado, formatoFecha } from "../utils/tramites";

// Agrupa los trámites por ciudadano. El DNI llega enmascarado desde la API (Ley 29733).
function agrupar(tramites) {
  const mapa = new Map();
  for (const t of tramites) {
    const clave = `${t.ciudadano}|${t.dniMasked}`;
    if (!mapa.has(clave)) mapa.set(clave, { clave, nombre: t.ciudadano, dni: t.dniMasked, tramites: [] });
    mapa.get(clave).tramites.push(t);
  }
  return [...mapa.values()].map((c) => {
    const ultimo = c.tramites.reduce((a, b) => (a.fechaRegistro > b.fechaRegistro ? a : b));
    return {
      ...c,
      total: c.tramites.length,
      abiertos: c.tramites.filter((t) => !estaCerrado(t)).length,
      ultimo
    };
  }).sort((a, b) => b.ultimo.fechaRegistro.localeCompare(a.ultimo.fechaRegistro));
}

function CiudadanosPage({ tramites, cargando }) {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState("");
  const [expandido, setExpandido] = useState(null);

  const ciudadanos = useMemo(() => agrupar(tramites), [tramites]);
  const filtrados = ciudadanos.filter((c) =>
    `${c.nombre} ${c.dni}`.toLowerCase().includes(busqueda.toLowerCase())
  );

  const columnas = [
    { titulo: "CIUDADANO", render: (c) => <strong>{c.nombre}</strong> },
    { titulo: "DNI", render: (c) => c.dni },
    { titulo: "TRÁMITES", render: (c) => c.total },
    { titulo: "EN CURSO", render: (c) => c.abiertos },
    { titulo: "ÚLTIMO TRÁMITE", render: (c) => `${c.ultimo.codigo} · ${formatoFecha(c.ultimo.fechaRegistro)}` },
    { titulo: "", render: (c) => <span className="muted">{expandido === c.clave ? "▲" : "▼"}</span> }
  ];

  const seleccionado = filtrados.find((c) => c.clave === expandido);

  return (
    <>
      <PageHeader titulo="Ciudadanos" descripcion="Solicitantes y su historial de trámites. Datos personales minimizados según Ley 29733." />

      <div className="panel">
        <SearchBox valor={busqueda} onCambiar={setBusqueda} placeholder="Buscar por nombre o últimos dígitos del DNI..." />
        <p className="muted small">{filtrados.length} ciudadanos</p>
        <DataTable
          columnas={columnas}
          filas={filtrados}
          cargando={cargando}
          getKey={(c) => c.clave}
          onFilaClick={(c) => setExpandido((v) => (v === c.clave ? null : c.clave))}
          vacio="No hay ciudadanos registrados."
        />
      </div>

      {seleccionado && (
        <div className="panel">
          <h3>Trámites de {seleccionado.nombre}</h3>
          <DataTable
            columnas={[
              { titulo: "CÓDIGO", render: (t) => t.codigo },
              { titulo: "TIPO", render: (t) => t.tipo },
              { titulo: "ÁREA", render: (t) => t.area },
              { titulo: "FECHA", render: (t) => t.fecha },
              { titulo: "ESTADO", render: (t) => <StatusBadge codigo={t.estadoCodigo}>{t.estado}</StatusBadge> }
            ]}
            filas={seleccionado.tramites}
            onFilaClick={(t) => navigate(`${RUTAS.TRAMITES}/${t.id}`)}
            vacio=""
          />
        </div>
      )}
    </>
  );
}

export default CiudadanosPage;
