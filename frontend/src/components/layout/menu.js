import {
  LayoutDashboard,
  FileText,
  Users,
  BrainCircuit,
  Bell,
  BarChart3,
  Settings
} from "lucide-react";

export const PAGINAS = {
  DASHBOARD: "Dashboard",
  TRAMITES: "Gestión de trámites",
  CIUDADANOS: "Ciudadanos",
  ML: "Machine Learning",
  NOTIFICACIONES: "Notificaciones",
  REPORTES: "Reportes",
  CONFIGURACION: "Configuración"
};

export const MENU = [
  { nombre: PAGINAS.DASHBOARD, icono: LayoutDashboard },
  { nombre: PAGINAS.TRAMITES, icono: FileText },
  { nombre: PAGINAS.CIUDADANOS, icono: Users },
  { nombre: PAGINAS.ML, icono: BrainCircuit },
  { nombre: PAGINAS.NOTIFICACIONES, icono: Bell },
  { nombre: PAGINAS.REPORTES, icono: BarChart3 },
  { nombre: PAGINAS.CONFIGURACION, icono: Settings }
];
