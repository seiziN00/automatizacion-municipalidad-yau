import React from "react";

function Skeleton({ alto = 16, ancho = "100%", style }) {
  return <span className="skeleton" style={{ height: alto, width: ancho, ...style }} aria-hidden="true" />;
}

export default Skeleton;
