import React, { useEffect } from "react";
import { X } from "lucide-react";

// Panel lateral modal; se cierra con Escape o clic en el fondo.
function Drawer({ abierto, titulo, onCerrar, children }) {
  useEffect(() => {
    if (!abierto) return undefined;
    const onKey = (e) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div className="drawer-overlay" onClick={onCerrar}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={titulo}
        onClick={(e) => e.stopPropagation()}>
        <header className="drawer-header">
          <h3>{titulo}</h3>
          <button className="icon-btn" aria-label="Cerrar" onClick={onCerrar}><X size={20} /></button>
        </header>
        <div className="drawer-body">{children}</div>
      </aside>
    </div>
  );
}

export default Drawer;
