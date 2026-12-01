import React, { useState } from "react";
import { buscarDni } from "../../api/tramites";
import { FORMULARIO_VACIO } from "../../constants/tramites";
import { useToast } from "../../context/ToastContext";

const MAX_MB = 10;

function TramiteForm({ onRegistrar, onCancelar }) {
  const toast = useToast();
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [archivo, setArchivo] = useState(null);
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [buscandoDni, setBuscandoDni] = useState(false);
  const [nombreConsultado, setNombreConsultado] = useState("");
  const [errorDni, setErrorDni] = useState("");

  const cambiarDni = (e) => {
    const dni = e.target.value.replace(/\D/g, "");
    setFormulario((f) => ({
      ...f,
      dni,
      ciudadano: dni !== f.dni && f.ciudadano === nombreConsultado ? "" : f.ciudadano,
    }));
    setErrorDni("");
  };

  const consultarDni = async () => {
    setBuscandoDni(true);
    setErrorDni("");
    try {
      const { nombres, apellidos } = await buscarDni(formulario.dni);
      const nombre = [nombres, apellidos].filter(Boolean).join(" ");
      setNombreConsultado(nombre);
      setFormulario((f) => ({ ...f, ciudadano: nombre }));
    } catch (err) {
      setErrorDni(err.status ? err.message : "No se pudo consultar el DNI en este momento.");
    } finally {
      setBuscandoDni(false);
    }
  };

  const actualizar = (campo) => (e) => {
    const { type, checked, value } = e.target;
    setFormulario((f) => ({ ...f, [campo]: type === "checkbox" ? checked : value }));
    setErrores((er) => ({ ...er, [campo]: undefined }));
  };

  const elegirArchivo = (e) => {
    const f = e.target.files[0] || null;
    if (f && f.size > MAX_MB * 1024 * 1024) {
      setErrores((er) => ({ ...er, archivo: `El PDF supera ${MAX_MB} MB` }));
      e.target.value = "";
      setArchivo(null);
      return;
    }
    setErrores((er) => ({ ...er, archivo: undefined, descripcion: undefined }));
    setArchivo(f);
  };

  const enviar = async (e) => {
    e.preventDefault();
    if (buscandoDni) return;
    if (!archivo && !formulario.descripcion.trim()) {
      setErrores({ descripcion: "Adjunte un PDF o ingrese una descripción" });
      return;
    }

    setGuardando(true);
    try {
      const data = await onRegistrar(formulario, archivo);
      setFormulario(FORMULARIO_VACIO);
      setArchivo(null);
      toast.exito(`Trámite ${data.codigo} registrado y derivado a ${data.areaDestino}`);
    } catch (err) {
      toast.error(`No se pudo registrar el trámite: ${err.message}`);
    } finally {
      setGuardando(false);
    }
  };

  const Error = ({ campo }) =>
    errores[campo] ? <span className="field-error" role="alert">{errores[campo]}</span> : null;

  return (
    <div className="panel form-panel">
      <h3>Registrar solicitud</h3>

      <form onSubmit={enviar} noValidate={false}>
        <div className="form-grid">
          <div>
            <label htmlFor="tf-dni">DNI</label>
            <div className="dni-lookup">
              <input id="tf-dni" required autoFocus inputMode="numeric" pattern="\d{8}" maxLength={8}
                title="8 dígitos" value={formulario.dni} onChange={cambiarDni}
                readOnly={buscandoDni} aria-describedby="tf-dni-ayuda" />
              <button type="button" className="secondary-btn" onClick={consultarDni}
                disabled={guardando || buscandoDni || !/^\d{8}$/.test(formulario.dni)}>
                {buscandoDni ? "Buscando..." : "Buscar DNI"}
              </button>
            </div>
            <small id="tf-dni-ayuda">La consulta es opcional. Puede ingresar el nombre manualmente.</small>
            {errorDni && <span className="field-error" role="alert">{errorDni}</span>}
            <span className="sr-only" role="status">
              {buscandoDni ? "Consultando DNI" : nombreConsultado && formulario.ciudadano === nombreConsultado
                ? "Se completaron los nombres y apellidos." : ""}
            </span>
          </div>

          <div>
            <label htmlFor="tf-ciudadano">Nombre del ciudadano (nombres y apellidos)</label>
            <input id="tf-ciudadano" required readOnly={buscandoDni}
              value={formulario.ciudadano}
              onChange={actualizar("ciudadano")} />
          </div>

          <div>
            <label htmlFor="tf-correo">Correo electrónico (opcional)</label>
            <input id="tf-correo" type="email"
              value={formulario.correo}
              onChange={actualizar("correo")} />
            <small>Recibirá avisos de cambio de estado.</small>
          </div>

          <div>
            <label htmlFor="tf-telefono">Teléfono (opcional)</label>
            <input id="tf-telefono" type="tel" pattern="[0-9+\s-]{6,15}"
              value={formulario.telefono}
              onChange={actualizar("telefono")} />
          </div>

          <div className="full-width">
            <label htmlFor="tf-archivo">Documento PDF (opcional, máx. {MAX_MB} MB)</label>
            <input id="tf-archivo" type="file" accept="application/pdf" onChange={elegirArchivo} />
            <Error campo="archivo" />
          </div>

          <div className="full-width">
            <label htmlFor="tf-descripcion">Descripción (obligatoria si no adjunta PDF)</label>
            <textarea id="tf-descripcion" rows={4}
              className={errores.descripcion ? "invalid" : ""}
              value={formulario.descripcion}
              onChange={actualizar("descripcion")} />
            <Error campo="descripcion" />
            <small>El tipo de trámite, el área y la prioridad se asignan automáticamente.</small>
          </div>

          <div className="full-width">
            <label className="checkbox">
              <input type="checkbox" required
                checked={formulario.consentimiento}
                onChange={actualizar("consentimiento")} />
              Autorizo el tratamiento de mis datos personales (Ley 29733)
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={guardando || buscandoDni}>
            {guardando ? "Clasificando y guardando..." : "Guardar trámite"}
          </button>
          <button type="button" className="secondary-btn" onClick={onCancelar}>
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export default TramiteForm;
