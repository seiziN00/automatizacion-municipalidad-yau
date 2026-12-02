import React, { useState } from "react";
import { UserPlus, Pencil } from "lucide-react";
import PageHeader from "../components/common/PageHeader";
import DataTable from "../components/common/DataTable";
import Drawer from "../components/common/Drawer";
import UsuarioForm from "../components/config/UsuarioForm";
import { useAsync } from "../hooks/useAsync";
import { useToast } from "../context/ToastContext";
import { useAuth, nombreCompleto } from "../context/AuthContext";
import * as api from "../api/auth";
import { saludAPI } from "../api/misc";
import { saludML } from "../api/ml";

const ROL = { ADMIN: "Administrador", OPERADOR: "Operador" };

function EstadoServicios() {
  const bd = useAsync(saludAPI);
  const ml = useAsync(saludML);
  return (
    <>
      <h3>Estado de los servicios</h3>
      <p role="status">Base de datos: {bd.cargando ? "Comprobando…" : !bd.error && bd.data?.db === "ok" ? "Conectada" : "No disponible"}</p>
      <p role="status">Machine Learning: {ml.cargando ? "Comprobando…" : ml.error ? "No disponible" : ml.data?.modelo_cargado ? "Modelo cargado" : "Modelo sin cargar"}</p>
      <button className="secondary-btn" disabled={bd.cargando || ml.cargando}
        onClick={() => { bd.recargar(); ml.recargar(); }}>Comprobar de nuevo</button>
    </>
  );
}

function ConfiguracionPage() {
  const toast = useToast();
  const { usuario: yo } = useAuth();
  const [pestana, setPestana] = useState("usuarios");
  const usuarios = useAsync(api.listarUsuarios);
  const areas = useAsync(api.listarAreas);
  const [editando, setEditando] = useState(undefined); // undefined = cerrado, null = nuevo

  const nombreArea = (c) => areas.data?.find((a) => a.codigo === c)?.nombre || c;

  const guardar = async (datos) => {
    if (editando) {
      await api.actualizarUsuario(editando.id, datos);
      toast.exito("Usuario actualizado");
    } else {
      await api.crearUsuario(datos);
      toast.exito("Usuario creado");
    }
    setEditando(undefined);
    usuarios.recargar();
  };

  const alternarActivo = async (u) => {
    try {
      await api.actualizarUsuario(u.id, { roles: u.roles, areas: u.areas, activo: !u.activo });
      toast.exito(u.activo ? `${nombreCompleto(u)} desactivado` : `${nombreCompleto(u)} activado`);
      usuarios.recargar();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const alternarArea = async (a) => {
    try {
      await api.actualizarArea(a.codigo, { activa: !a.activa });
      areas.recargar();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const renombrarArea = async (a) => {
    const nombre = window.prompt("Nuevo nombre del área", a.nombre);
    if (!nombre || nombre === a.nombre) return;
    try {
      await api.actualizarArea(a.codigo, { nombre });
      toast.exito("Área actualizada");
      areas.recargar();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const columnasUsuarios = [
    {
      titulo: "USUARIO",
      render: (u) => (
        <div>
          <strong>{nombreCompleto(u)}</strong>{u.id === yo?.id && <span className="chip">Usted</span>}
          <div className="muted small">{u.correo}</div>
        </div>
      )
    },
    { titulo: "ROL", render: (u) => u.roles.filter((r) => ROL[r]).map((r) => ROL[r]).join(", ") },
    {
      titulo: "ÁREAS",
      render: (u) => u.areas.length
        ? <div className="chips">{u.areas.map((a) => <span key={a} className="chip">{nombreArea(a)}</span>)}</div>
        : <span className="muted">Todas</span>
    },
    {
      titulo: "ESTADO",
      render: (u) => (
        <span className="status" data-estado={u.activo ? "aprobado" : "rechazado"}>
          {u.activo ? "Activo" : "Inactivo"}
        </span>
      )
    },
    {
      titulo: "",
      render: (u) => (
        <div className="row nowrap">
          <button className="icon-btn" aria-label={`Editar ${nombreCompleto(u)}`} onClick={() => setEditando(u)}>
            <Pencil size={16} />
          </button>
          {u.id !== yo?.id && (
            <button className="link" onClick={() => alternarActivo(u)}>{u.activo ? "Desactivar" : "Activar"}</button>
          )}
        </div>
      )
    }
  ];

  const columnasAreas = [
    { titulo: "CÓDIGO", render: (a) => <code>{a.codigo}</code> },
    { titulo: "NOMBRE", render: (a) => a.nombre },
    {
      titulo: "ESTADO",
      render: (a) => (
        <span className="status" data-estado={a.activa ? "aprobado" : "finalizado"}>
          {a.activa ? "Activa" : "Inactiva"}
        </span>
      )
    },
    {
      titulo: "",
      render: (a) => (
        <div className="row nowrap">
          <button className="link" onClick={() => renombrarArea(a)}>Renombrar</button>
          <button className="link" onClick={() => alternarArea(a)}>{a.activa ? "Desactivar" : "Activar"}</button>
        </div>
      )
    }
  ];

  return (
    <>
      <PageHeader titulo="Configuración" descripcion="Personal municipal, roles y áreas.">
        {pestana === "usuarios" && (
          <button className="primary-btn" onClick={() => setEditando(null)}>
            <UserPlus size={17} /> Nuevo usuario
          </button>
        )}
      </PageHeader>

      <div className="tabs" role="tablist">
        {[["usuarios", "Usuarios"], ["areas", "Áreas"], ["servicios", "Servicios"]].map(([k, v]) => (
          <button key={k} role="tab" aria-selected={pestana === k}
            className={`tab ${pestana === k ? "active" : ""}`} onClick={() => setPestana(k)}>
            {v}
          </button>
        ))}
      </div>

      <div className="panel">
        {pestana === "usuarios" ? (
          <>
            {usuarios.error && <div className="callout warn">{usuarios.error}</div>}
            <DataTable columnas={columnasUsuarios} filas={usuarios.data || []} cargando={usuarios.cargando}
              vacio="No hay usuarios del personal." />
          </>
        ) : pestana === "areas" ? (
          <>
            {areas.error && <div className="callout warn">{areas.error}</div>}
            <p className="muted small">El clasificador deriva los trámites a estas áreas. Desactivar un área no afecta a los trámites existentes.</p>
            <DataTable columnas={columnasAreas} filas={areas.data || []} cargando={areas.cargando}
              getKey={(a) => a.codigo} vacio="No hay áreas." />
          </>
        ) : <EstadoServicios />}
      </div>

      <Drawer abierto={editando !== undefined}
        titulo={editando ? `Editar ${nombreCompleto(editando)}` : "Nuevo usuario"}
        onCerrar={() => setEditando(undefined)}>
        {editando !== undefined && (
          <UsuarioForm key={editando?.id || "nuevo"} usuario={editando} areas={areas.data || []}
            onGuardar={guardar} onCancelar={() => setEditando(undefined)} />
        )}
      </Drawer>
    </>
  );
}

export default ConfiguracionPage;
