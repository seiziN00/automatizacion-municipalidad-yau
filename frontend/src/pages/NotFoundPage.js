import React from "react";
import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <div className="panel empty-state">
      <h2>404</h2>
      <p>La página que busca no existe.</p>
      <Link className="primary-btn" to="/">Volver al inicio</Link>
    </div>
  );
}

export default NotFoundPage;
