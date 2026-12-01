import React from "react";
import Skeleton from "./Skeleton";

/**
 * Tabla reutilizable.
 * columnas: [{ titulo, render: (fila) => node }]
 * onFilaClick: opcional, hace las filas navegables (clic / Enter).
 */
function DataTable({ columnas, filas, vacio, cargando, onFilaClick, getKey = (f) => f.id, claseFila }) {
  const interactiva = Boolean(onFilaClick);

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            {columnas.map((c) => <th key={c.titulo}>{c.titulo}</th>)}
          </tr>
        </thead>
        <tbody>
          {cargando && filas.length === 0 ? (
            [0, 1, 2].map((i) => (
              <tr key={i}>
                {columnas.map((c) => <td key={c.titulo}><Skeleton /></td>)}
              </tr>
            ))
          ) : filas.length === 0 ? (
            <tr>
              <td colSpan={columnas.length} className="empty">{vacio}</td>
            </tr>
          ) : filas.map((fila) => (
            <tr
              key={getKey(fila)}
              className={`${interactiva ? "clickable" : ""} ${claseFila ? claseFila(fila) : ""}`}
              tabIndex={interactiva ? 0 : undefined}
              onClick={interactiva ? () => onFilaClick(fila) : undefined}
              onKeyDown={interactiva ? (e) => e.key === "Enter" && onFilaClick(fila) : undefined}
            >
              {columnas.map((c) => <td key={c.titulo}>{c.render(fila)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
