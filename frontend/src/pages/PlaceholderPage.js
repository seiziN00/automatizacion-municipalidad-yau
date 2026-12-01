import React from "react";

// Página simple para módulos aún no conectados al backend.
function PlaceholderPage({ titulo, mensaje }) {
  return (
    <div className="panel">
      <h2>{titulo}</h2>
      <p>{mensaje}</p>
    </div>
  );
}

export default PlaceholderPage;
