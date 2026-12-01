import {
  LayoutDashboard,
  FileText,
  Users,
  BrainCircuit,
  Bell,
  BarChart3,
  Settings
} from "lucide-react";

// Rutas de la aplicación (fuente única para menú, router y títulos).
export const RUTAS = {
  DASHBOARD: "/",
  TRAMITES: "/tramites",
  CIUDADANOS: "/ciudadanos",
  ML: "/machine-learning",
  NOTIFICACIONES: "/notificaciones",
  REPORTES: "/reportes",
  CONFIGURACION: "/configuracion",
  CONSULTA: "/consulta"
};

export const MENU = [
  { nombre: "Dashboard", ruta: RUTAS.DASHBOARD, icono: LayoutDashboard },
  { nombre: "Gestión de trámites", ruta: RUTAS.TRAMITES, icono: FileText },
  { nombre: "Ciudadanos", ruta: RUTAS.CIUDADANOS, icono: Users },
  { nombre: "Machine Learning", ruta: RUTAS.ML, icono: BrainCircuit },
  { nombre: "Notificaciones", ruta: RUTAS.NOTIFICACIONES, icono: Bell },
  { nombre: "Reportes", ruta: RUTAS.REPORTES, icono: BarChart3 },
  { nombre: "Configuración", ruta: RUTAS.CONFIGURACION, icono: Settings, rol: "ADMIN" }
];

export const menuPara = (usuario) => MENU.filter((m) => !m.rol || usuario?.roles?.includes(m.rol));

export function tituloDeRuta(pathname) {
  const item = [...MENU]
    .sort((a, b) => b.ruta.length - a.ruta.length)
    .find((m) => (m.ruta === "/" ? pathname === "/" : pathname.startsWith(m.ruta)));
  return item?.nombre || "Página no encontrada";
}
