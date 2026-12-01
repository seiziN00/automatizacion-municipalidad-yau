import React from "react";

function PageHeader({ titulo, descripcion, children }) {
  return (
    <div className="section-heading">
      <div>
        <h2>{titulo}</h2>
        {descripcion && <p>{descripcion}</p>}
      </div>
      {children}
    </div>
  );
}

export default PageHeader;
