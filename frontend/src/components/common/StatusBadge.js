import React from "react";

// Etiqueta de estado con color según el código (ver .status[data-estado] en App.css).
function StatusBadge({ codigo, children }) {
  return (
    <span className="status" data-estado={codigo}>
      {children}
    </span>
  );
}

export default StatusBadge;
