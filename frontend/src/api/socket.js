import { io } from "socket.io-client";
import { API_URL } from "../constants/tramites";

// El servidor Socket.IO comparte host con la API Express (sin el sufijo /api).
const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

export const crearSocket = () =>
  io(SOCKET_URL, { transports: ["websocket", "polling"], reconnectionDelayMax: 10000 });
