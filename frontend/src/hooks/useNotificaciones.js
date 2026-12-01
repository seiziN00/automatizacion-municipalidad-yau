import { useCallback, useEffect, useState } from "react";
import { listarNotificaciones, marcarLeida } from "../api/misc";

const INTERVALO_MS = 30000;

// Notificaciones con refresco periódico (sin Socket.IO cliente por ahora).
export function useNotificaciones() {
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    try {
      const data = await listarNotificaciones();
      setNotificaciones([...data].sort((a, b) => (b.fecha || "").localeCompare(a.fecha || "")));
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, INTERVALO_MS);
    return () => clearInterval(t);
  }, [cargar]);

  const marcar = useCallback(async (id) => {
    await marcarLeida(id);
    setNotificaciones((prev) => prev.map((n) => (n.id === id ? { ...n, leida: true } : n)));
  }, []);

  const noLeidas = notificaciones.filter((n) => !n.leida).length;

  return { notificaciones, cargando, error, noLeidas, recargar: cargar, marcarLeida: marcar };
}
