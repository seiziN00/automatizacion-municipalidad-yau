import React from "react";
import { WifiOff } from "lucide-react";

function ErrorBanner({ mensaje, onReintentar }) {
  if (!mensaje) return null;

  return (
    <div className="callout danger" role="alert">
      <WifiOff size={20} />
      <div>
        <strong>No se pudo conectar con el servidor.</strong>
        <p className="small">Los datos mostrados pueden estar desactualizados.</p>
        {process.env.NODE_ENV === "development" && (
          <details className="small">
            <summary>Detalles técnicos</summary>
            {mensaje} — verifique que el backend (npm.cmd start en backend/) y MySQL estén en ejecución.
          </details>
        )}
      </div>
      <button className="secondary-btn" onClick={onReintentar}>Reintentar</button>
    </div>
  );
}

export default ErrorBanner;
