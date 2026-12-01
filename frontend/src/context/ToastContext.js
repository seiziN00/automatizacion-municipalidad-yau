import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { CheckCircle, AlertTriangle, Info, X } from "lucide-react";

const ToastContext = createContext(null);
const ICONOS = { exito: CheckCircle, error: AlertTriangle, info: Info };

// Notificaciones emergentes no bloqueantes (reemplazan a alert()).
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const siguienteId = useRef(0);

  const cerrar = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const mostrar = useCallback((mensaje, tipo = "info", duracion = 5000) => {
    const id = ++siguienteId.current;
    setToasts((t) => [...t, { id, mensaje, tipo }]);
    setTimeout(() => cerrar(id), duracion);
  }, [cerrar]);

  const estable = useMemo(() => ({
    exito: (m) => mostrar(m, "exito"),
    error: (m) => mostrar(m, "error", 7000),
    info: (m) => mostrar(m, "info")
  }), [mostrar]);

  return (
    <ToastContext.Provider value={estable}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map(({ id, mensaje, tipo }) => {
          const Icon = ICONOS[tipo];
          return (
            <div key={id} className={`toast toast-${tipo}`} role={tipo === "error" ? "alert" : "status"}>
              <Icon size={18} />
              <span>{mensaje}</span>
              <button aria-label="Cerrar" onClick={() => cerrar(id)}><X size={16} /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
