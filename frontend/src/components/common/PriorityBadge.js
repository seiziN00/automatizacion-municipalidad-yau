import React from "react";

function PriorityBadge({ nivel, puntaje }) {
  if (!nivel) return "—";
  return (
    <span className="priority" data-nivel={nivel} title={puntaje != null ? `Puntaje ${puntaje}/100` : undefined}>
      {nivel.charAt(0).toUpperCase() + nivel.slice(1)}
      {puntaje != null && <small> {puntaje}</small>}
    </span>
  );
}

export default PriorityBadge;
