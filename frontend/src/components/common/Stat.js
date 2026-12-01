import React from "react";
import Skeleton from "./Skeleton";

function Stat({ titulo, valor, icono, cargando, tono }) {
  return (
    <div className="stat-card" data-tono={tono}>
      <div className="stat-icon">{icono}</div>
      <p>{titulo}</p>
      <h2>{cargando ? <Skeleton alto={28} ancho={60} /> : valor}</h2>
    </div>
  );
}

export default Stat;
