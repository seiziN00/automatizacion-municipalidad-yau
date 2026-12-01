import { useEffect, useRef, useState } from "react";
import { crearSocket } from "../api/socket";
import { sesion } from "../api/client";

/**
 * Conexión en tiempo real del personal (sala "staff").
 * handlers: { onActualizado(data), onCritico(data) }
 * Devuelve `conectado` para mostrar el estado en la interfaz.
 */
export function useRealtimeStaff(handlers) {
  const [conectado, setConectado] = useState(false);
  const ref = useRef(handlers);
  ref.current = handlers;

  useEffect(() => {
    const socket = crearSocket();
    socket.on("connect", () => socket.emit("suscribir_staff", { token: sesion.obtener() }));
    socket.on("suscripcion_staff", ({ ok }) => setConectado(Boolean(ok)));
    socket.on("disconnect", () => setConectado(false));
    socket.on("tramite_actualizado", (d) => ref.current.onActualizado?.(d));
    socket.on("tramite_critico", (d) => ref.current.onCritico?.(d));
    return () => socket.disconnect();
  }, []);

  return conectado;
}

// Suscripción del ciudadano a su propio trámite (requiere código + DNI).
export function useRealtimeCiudadano(credenciales, onNotificacion) {
  const ref = useRef(onNotificacion);
  ref.current = onNotificacion;
  const codigo = credenciales?.codigo;
  const dni = credenciales?.dni;

  useEffect(() => {
    if (!codigo || !dni) return undefined;
    const socket = crearSocket();
    socket.on("connect", () => socket.emit("suscribir", { codigo, dni }));
    socket.on("notificacion", (n) => ref.current?.(n));
    return () => socket.disconnect();
  }, [codigo, dni]);
}
