import { useCallback, useEffect, useState } from "react";
import * as api from "../api/tramites";
import { aVista } from "../utils/tramites";

// Estado y operaciones de los trámites (persistidos en MySQL vía la API).
// La lista conserva el orden del backend: vencidos > prioridad > antigüedad.
export function useTramites() {
  const [tramites, setTramites] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const data = await api.listarTramites();
      setTramites(data.map(aVista));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const reemplazar = useCallback((t) => {
    const vista = aVista(t);
    setTramites((prev) => {
      const existe = prev.some((x) => x.id === vista.id);
      return existe ? prev.map((x) => (x.id === vista.id ? vista : x)) : [vista, ...prev];
    });
  }, []);

  const registrar = useCallback(async (formulario, archivo) => {
    const data = await api.registrarTramite(formulario, archivo);
    reemplazar(data);
    return data;
  }, [reemplazar]);

  const cambiarEstado = useCallback(async (id, estado, comentario) => {
    const { tramite } = await api.cambiarEstado(id, estado, comentario);
    reemplazar(tramite);
    return tramite;
  }, [reemplazar]);

  const corregir = useCallback(async (id, categoria, prioridad) => {
    const tramite = await api.corregirClasificacion(id, categoria, prioridad);
    reemplazar(tramite);
    return tramite;
  }, [reemplazar]);

  return { tramites, cargando, error, recargar: cargar, registrar, cambiarEstado, corregir };
}
