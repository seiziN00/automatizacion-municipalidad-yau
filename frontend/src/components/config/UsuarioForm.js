import React, { useState } from "react";

const ROLES = [
  { codigo: "OPERADOR", nombre: "Operador", desc: "Gestiona trámites de sus áreas" },
  { codigo: "ADMIN", nombre: "Administrador", desc: "Acceso total, usuarios y reentrenamiento" }
];

// Alta y edición de usuarios del personal. `usuario` null = alta.
function UsuarioForm({ usuario, areas, onGuardar, onCancelar }) {
  const editando = Boolean(usuario);
  const [f, setF] = useState({
    correo: usuario?.correo || "",
    nombres: usuario?.nombres || "",
    apellidos: usuario?.apellidos || "",
    contrasena: "",
    roles: usuario?.roles?.filter((r) => r !== "CIUDADANO") || ["OPERADOR"],
    areas: usuario?.areas || []
  });
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  const campo = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const alternar = (k, v) => setF((x) => ({
    ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v]
  }));

  const enviar = async (e) => {
    e.preventDefault();
    if (!f.roles.length) return setError("Seleccione al menos un rol.");
    if (!editando && f.contrasena.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    setGuardando(true);
    setError("");
    try {
      const datos = { nombres: f.nombres, apellidos: f.apellidos, roles: f.roles, areas: f.areas };
      if (!editando) datos.correo = f.correo;
      if (f.contrasena) datos.contrasena = f.contrasena;
      await onGuardar(datos);
    } catch (err) {
      setError(err.message);
      setGuardando(false);
    }
  };

  return (
    <form className="stack" onSubmit={enviar}>
      {error && <div className="callout danger" role="alert">{error}</div>}

      <div className="form-grid">
        <div className="full-width">
          <label htmlFor="uf-correo">Correo institucional</label>
          <input id="uf-correo" type="email" required disabled={editando}
            value={f.correo} onChange={campo("correo")} />
        </div>
        <div>
          <label htmlFor="uf-nombres">Nombres</label>
          <input id="uf-nombres" required value={f.nombres} onChange={campo("nombres")} />
        </div>
        <div>
          <label htmlFor="uf-apellidos">Apellidos</label>
          <input id="uf-apellidos" value={f.apellidos} onChange={campo("apellidos")} />
        </div>
        <div className="full-width">
          <label htmlFor="uf-pass">{editando ? "Nueva contraseña (dejar vacío para no cambiar)" : "Contraseña"}</label>
          <input id="uf-pass" type="password" autoComplete="new-password" minLength={8}
            required={!editando} value={f.contrasena} onChange={campo("contrasena")} />
          <small>Mínimo 8 caracteres.</small>
        </div>
      </div>

      <fieldset className="choice-group">
        <legend>Rol</legend>
        {ROLES.map((r) => (
          <label key={r.codigo} className="choice">
            <input type="checkbox" checked={f.roles.includes(r.codigo)} onChange={() => alternar("roles", r.codigo)} />
            <span><strong>{r.nombre}</strong><small>{r.desc}</small></span>
          </label>
        ))}
      </fieldset>

      <fieldset className="choice-group">
        <legend>Áreas asignadas</legend>
        <div className="chips-select">
          {areas.map((a) => (
            <label key={a.codigo} className={`chip-toggle ${f.areas.includes(a.codigo) ? "on" : ""}`}>
              <input type="checkbox" className="sr-only" checked={f.areas.includes(a.codigo)}
                onChange={() => alternar("areas", a.codigo)} />
              {a.nombre}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-actions">
        <button className="primary-btn" disabled={guardando}>
          {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Crear usuario"}
        </button>
        <button type="button" className="secondary-btn" onClick={onCancelar}>Cancelar</button>
      </div>
    </form>
  );
}

export default UsuarioForm;
