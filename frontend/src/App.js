import React, { useState, useEffect, useCallback } from "react";
import "./App.css";

import {
  LayoutDashboard,
  FileText,
  Users,
  BrainCircuit,
  Bell,
  BarChart3,
  Settings,
  LogOut,
  Search,
  Plus,
  Clock,
  CheckCircle,
  AlertTriangle,
  Menu,
  X,
  Building2
} from "lucide-react";

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from "chart.js";

import { Doughnut, Bar } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
);

// URL del backend Express (configurable con REACT_APP_API_URL en frontend/.env).
const API = process.env.REACT_APP_API_URL || "http://localhost:4000/api";

const ESTADOS = {
  registrado: "Registrado", en_revision: "En revisión", observado: "Observado",
  aprobado: "Aprobado", rechazado: "Rechazado", finalizado: "Finalizado"
};
const CERRADOS = ["finalizado", "rechazado"];
const FORMULARIO_VACIO = { ciudadano: "", dni: "", correo: "", telefono: "", descripcion: "", consentimiento: false };

const etiqueta = (s) => (s || "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

// Adapta la respuesta de la API a los campos que muestra la interfaz.
function aVista(t) {
  return {
    id: t.id,
    codigo: t.codigo,
    ciudadano: t.ciudadano?.nombre || "",
    tipo: etiqueta(t.categoria),
    area: t.areaDestino,
    fecha: new Date(t.fechaRegistro).toLocaleDateString("es-PE"),
    fechaRegistro: t.fechaRegistro,
    estadoCodigo: t.estado,
    estado: ESTADOS[t.estado] || t.estado,
    prioridad: t.prioridad?.nivel
  };
}

function App() {

  const [pagina, setPagina] = useState("Dashboard");
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [busqueda, setBusqueda] = useState("");

  const [tramites, setTramites] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [archivo, setArchivo] = useState(null);

  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);

  // Los trámites viven en MySQL: se cargan desde la API al abrir la página.
  const cargarTramites = useCallback(async () => {
    try {
      const r = await fetch(`${API}/tramites`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || `Error ${r.status}`);
      setTramites(
        data.map(aVista).sort((a, b) => a.fechaRegistro.localeCompare(b.fechaRegistro))
      );
      setError("");
    } catch (err) {
      setError(`No se pudo conectar con el backend (${API}): ${err.message}`);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTramites();
  }, [cargarTramites]);

  const menu = [
    { nombre: "Dashboard", icono: LayoutDashboard },
    { nombre: "Gestión de trámites", icono: FileText },
    { nombre: "Ciudadanos", icono: Users },
    { nombre: "Machine Learning", icono: BrainCircuit },
    { nombre: "Notificaciones", icono: Bell },
    { nombre: "Reportes", icono: BarChart3 },
    { nombre: "Configuración", icono: Settings }
  ];

  const cambiarPagina = (nombre) => {
    setPagina(nombre);
    setMenuAbierto(false);
    setMostrarFormulario(false);
  };

  const registrarTramite = async (e) => {
    e.preventDefault();
    if (!archivo && !formulario.descripcion.trim()) {
      alert("Adjunte un PDF o ingrese una descripción");
      return;
    }

    // multipart/form-data con los campos que espera POST /api/tramites.
    const fd = new FormData();
    fd.append("nombre", formulario.ciudadano);
    fd.append("dni", formulario.dni);
    if (formulario.correo) fd.append("correo", formulario.correo);
    if (formulario.telefono) fd.append("telefono", formulario.telefono);
    if (formulario.descripcion) fd.append("descripcion", formulario.descripcion);
    fd.append("consentimiento", String(formulario.consentimiento));
    if (archivo) fd.append("archivo", archivo);

    setGuardando(true);
    try {
      const r = await fetch(`${API}/tramites`, { method: "POST", body: fd });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `Error ${r.status}`);

      setTramites(prev => [...prev, aVista(data)]);
      setFormulario(FORMULARIO_VACIO);
      setArchivo(null);
      setMostrarFormulario(false);
      alert(`Trámite ${data.codigo} registrado y derivado a ${data.areaDestino}`);
    } catch (err) {
      alert(`No se pudo registrar el trámite: ${err.message}`);
    } finally {
      setGuardando(false);
    }
  };

  const pendientes = tramites.filter(
    t => !CERRADOS.includes(t.estadoCodigo)
  ).length;

  const finalizados = tramites.filter(
    t => CERRADOS.includes(t.estadoCodigo)
  ).length;

  const prioridadAlta = tramites.filter(
    t => t.prioridad === "alta" && !CERRADOS.includes(t.estadoCodigo)
  ).length;

  const filtrados = tramites.filter(t =>
    `${t.codigo} ${t.ciudadano} ${t.tipo}`
      .toLowerCase()
      .includes(busqueda.toLowerCase())
  );

  // Áreas reales devueltas por el backend (las asigna el clasificador).
  const conteoAreas = tramites.reduce((acc, t) => {
    acc[t.area] = (acc[t.area] || 0) + 1;
    return acc;
  }, {});

  const datosDona = {
    labels: ["Pendientes", "Finalizados"],
    datasets: [{
      data: [pendientes, finalizados],
      backgroundColor: ["#F59E0B", "#10B981"],
      borderWidth: 0
    }]
  };

  const datosBarras = {
    labels: Object.keys(conteoAreas),
    datasets: [{
      label: "Trámites registrados",
      data: Object.values(conteoAreas),
      backgroundColor: "#2563EB",
      borderRadius: 7
    }]
  };

  const renderContenido = () => {

    switch (pagina) {

      case "Gestión de trámites":
        return (
          <>
            <div className="section-heading">
              <div>
                <h2>Gestión de trámites</h2>
                <p>Administra los expedientes municipales.</p>
              </div>

              <button className="primary-btn"
                onClick={() => setMostrarFormulario(!mostrarFormulario)}>
                <Plus size={18} /> Nuevo trámite
              </button>
            </div>

            {mostrarFormulario && (
              <div className="panel form-panel">
                <h3>Registrar solicitud</h3>

                <form onSubmit={registrarTramite}>

                  <div className="form-grid">

                    <div>
                      <label>Nombre del ciudadano</label>
                      <input required
                        value={formulario.ciudadano}
                        onChange={e => setFormulario({
                          ...formulario,
                          ciudadano: e.target.value
                        })} />
                    </div>

                    <div>
                      <label>DNI</label>
                      <input required inputMode="numeric" pattern="\d{8}" maxLength={8}
                        title="8 dígitos"
                        value={formulario.dni}
                        onChange={e => setFormulario({
                          ...formulario,
                          dni: e.target.value.replace(/\D/g, "")
                        })} />
                    </div>

                    <div>
                      <label>Correo electrónico (opcional)</label>
                      <input type="email"
                        value={formulario.correo}
                        onChange={e => setFormulario({
                          ...formulario,
                          correo: e.target.value
                        })} />
                    </div>

                    <div>
                      <label>Teléfono (opcional)</label>
                      <input type="tel"
                        value={formulario.telefono}
                        onChange={e => setFormulario({
                          ...formulario,
                          telefono: e.target.value
                        })} />
                    </div>

                    <div className="full-width">
                      <label>Documento PDF (opcional)</label>
                      <input type="file" accept="application/pdf"
                        onChange={e => setArchivo(e.target.files[0] || null)} />
                    </div>

                    <div className="full-width">
                      <label>Descripción (obligatoria si no adjunta PDF)</label>
                      <textarea
                        value={formulario.descripcion}
                        onChange={e => setFormulario({
                          ...formulario,
                          descripcion: e.target.value
                        })} />
                      <small>El tipo de trámite y el área se asignan automáticamente.</small>
                    </div>

                    <div className="full-width">
                      <label>
                        <input type="checkbox" required
                          checked={formulario.consentimiento}
                          onChange={e => setFormulario({
                            ...formulario,
                            consentimiento: e.target.checked
                          })} />
                        {" "}Autorizo el tratamiento de mis datos personales (Ley 29733)
                      </label>
                    </div>

                  </div>

                  <div className="form-actions">
                    <button type="submit" className="primary-btn" disabled={guardando}>
                      {guardando ? "Guardando..." : "Guardar trámite"}
                    </button>

                    <button type="button" className="secondary-btn"
                      onClick={() => setMostrarFormulario(false)}>
                      Cancelar
                    </button>
                  </div>

                </form>
              </div>
            )}

            <div className="panel">

              <div className="search-box">
                <Search size={19} />
                <input
                  placeholder="Buscar código, ciudadano o trámite..."
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                />
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>CÓDIGO</th>
                      <th>CIUDADANO</th>
                      <th>TIPO</th>
                      <th>ÁREA</th>
                      <th>FECHA</th>
                      <th>ESTADO</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filtrados.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty">
                          {cargando ? "Cargando trámites..." : "No existen trámites registrados."}
                        </td>
                      </tr>
                    ) : filtrados.map(t => (
                      <tr key={t.id}>
                        <td>{t.codigo}</td>
                        <td>{t.ciudadano}</td>
                        <td>{t.tipo}</td>
                        <td>{t.area}</td>
                        <td>{t.fecha}</td>
                        <td>
                          <span className="status pending">
                            {t.estado}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );

      case "Machine Learning":
        return (
          <>
            <div className="section-heading">
              <div>
                <h2>Inteligencia Artificial</h2>
                <p>Predicción de retrasos y clasificación de prioridades.</p>
              </div>
            </div>

            <div className="panel">
              <div className="ai-heading">
                <BrainCircuit size={38} />
                <div>
                  <h3>Modelo Random Forest</h3>
                  <p>Servicio predictivo pendiente de conectar con Python.</p>
                </div>
              </div>

              <div className="ai-message">
                El modelo analizará los datos históricos para identificar
                expedientes con mayor riesgo de retraso.
              </div>

              <h3>Trámites registrados para análisis: {tramites.length}</h3>
              <p>Las prioridades se mostrarán cuando se conecte el modelo entrenado.</p>
            </div>
          </>
        );

      case "Ciudadanos":
        return (
          <div className="panel">
            <h2>Gestión de ciudadanos</h2>
            <p>Los registros de ciudadanos aparecerán aquí al conectar MySQL.</p>
          </div>
        );

      case "Notificaciones":
        return (
          <div className="panel">
            <h2>Centro de notificaciones</h2>
            <p>Las notificaciones se habilitarán mediante el backend y Nodemailer.</p>
          </div>
        );

      case "Reportes":
        return (
          <>
            <div className="section-heading">
              <div>
                <h2>Reportes estadísticos</h2>
                <p>Indicadores de gestión municipal.</p>
              </div>
            </div>

            <div className="stats-grid">
              <Stat titulo="Total de trámites" valor={tramites.length} icono={<FileText />} />
              <Stat titulo="Pendientes" valor={pendientes} icono={<Clock />} />
              <Stat titulo="Finalizados" valor={finalizados} icono={<CheckCircle />} />
            </div>
          </>
        );

      default:
        return (
          <>
            <div className="welcome">
              <div>
                <h2>¡Bienvenido al sistema municipal!</h2>
                <p>Controla y administra los trámites de la Municipalidad Provincial de Yau.</p>
              </div>

              <button className="primary-btn"
                onClick={() => cambiarPagina("Gestión de trámites")}>
                <Plus size={18} /> Nuevo trámite
              </button>
            </div>

            <div className="stats-grid">
              <Stat titulo="Total de trámites" valor={tramites.length} icono={<FileText />} />
              <Stat titulo="Pendientes" valor={pendientes} icono={<Clock />} />
              <Stat titulo="Finalizados" valor={finalizados} icono={<CheckCircle />} />
              <Stat titulo="Prioridad alta" valor={prioridadAlta} icono={<AlertTriangle />} />
            </div>

            <div className="dashboard-grid">

              <div className="panel">
                <h3>Estado de los trámites</h3>
                <div className="chart-container">
                  <Doughnut data={datosDona} options={{
                    maintainAspectRatio: false,
                    plugins: { legend: { position: "bottom" } }
                  }} />
                </div>
              </div>

              <div className="panel">
                <h3>Trámites por área</h3>
                <div className="chart-container">
                  <Bar data={datosBarras} options={{
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
                  }} />
                </div>
              </div>

            </div>

            <div className="panel">
              <h3>Actividad reciente</h3>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>CÓDIGO</th>
                      <th>CIUDADANO</th>
                      <th>TRÁMITE</th>
                      <th>ESTADO</th>
                    </tr>
                  </thead>

                  <tbody>
                    {tramites.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="empty">
                          Todavía no existen solicitudes registradas.
                        </td>
                      </tr>
                    ) : tramites.slice(-5).reverse().map(t => (
                      <tr key={t.id}>
                        <td>{t.codigo}</td>
                        <td>{t.ciudadano}</td>
                        <td>{t.tipo}</td>
                        <td><span className="status pending">{t.estado}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
    }
  };

  return (
    <div className="app-container">

      {menuAbierto && (
        <div className="mobile-overlay"
          onClick={() => setMenuAbierto(false)} />
      )}

      <aside className={`sidebar ${menuAbierto ? "open" : ""}`}>

        <div className="logo">
          <div className="logo-icon">
            <Building2 size={25} />
          </div>

          <div>
            <h2>MUNICIPALIDAD</h2>
            <span>PROVINCIAL DE YAU</span>
          </div>

          <button className="close-menu"
            onClick={() => setMenuAbierto(false)}>
            <X />
          </button>
        </div>

        <p className="menu-title">MENÚ PRINCIPAL</p>

        <nav>
          {menu.map(item => {
            const Icon = item.icono;

            return (
              <button
                key={item.nombre}
                className={`menu-link ${pagina === item.nombre ? "active" : ""}`}
                onClick={() => cambiarPagina(item.nombre)}
              >
                <Icon size={19} />
                {item.nombre}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">AD</div>
          <div>
            <strong>Administrador</strong>
            <small>Panel administrativo</small>
          </div>
        </div>

      </aside>

      <main className="main-content">

        <header className="topbar">
          <button className="mobile-menu"
            onClick={() => setMenuAbierto(true)}>
            <Menu />
          </button>

          <div>
            <h1>{pagina}</h1>
            <p>Sistema Inteligente de Gestión Municipal</p>
          </div>

          <div className="top-profile">
            <Bell size={21} />
            <div className="avatar">AD</div>
            <span>Administrador</span>
          </div>
        </header>

        <div className="content">
          {error && (
            <div className="panel" role="alert" style={{ borderLeft: "4px solid #DC2626" }}>
              <strong>{error}</strong>
              <p>Verifique que el backend (npm.cmd start en backend/) y MySQL de XAMPP estén en ejecución.</p>
              <button className="secondary-btn" onClick={cargarTramites}>Reintentar</button>
            </div>
          )}
          {renderContenido()}
        </div>

        <footer>
          © 2026 Municipalidad Provincial de Yau.
          Sistema Inteligente de Gestión de Trámites.
        </footer>

      </main>

    </div>
  );
}

function Stat({ titulo, valor, icono }) {
  return (
    <div className="stat-card">
      <div className="stat-icon">{icono}</div>
      <p>{titulo}</p>
      <h2>{valor}</h2>
    </div>
  );
}

export default App;
