# Automatización Municipalidad Yau

Sistema de gestión de trámites con clasificación automática de documentos PDF mediante NLP.

```
frontend (React :3000) ──► backend (Express :4000) ──► ml-service (FastAPI + scikit-learn :8000)
                               │  Socket.IO / SMTP (alertas)
                               └─ MySQL (database/schema.sql), uploads/
```

## frontend (React)

```bash
cd frontend
npm install
npm start            # http://localhost:3000  (REACT_APP_API_URL=http://localhost:4000/api por defecto)
npm test             # pruebas unitarias (Jest + Testing Library)
npm run build        # build de producción (servir con fallback SPA: `npx serve -s build`)
```

| Ruta | Pantalla |
|---|---|
| `/` | Dashboard: KPIs, gráficos y trámites que requieren atención |
| `/tramites` · `/tramites/:id` | Bandeja con filtros en la URL, exportación CSV y panel de detalle (cambio de estado, PDF, corrección ML) |
| `/ciudadanos` | Solicitantes e historial de trámites (DNI enmascarado) |
| `/machine-learning` | Estado del servicio, métricas, prueba del clasificador y reentrenamiento |
| `/notificaciones` | Avisos enviados al ciudadano |
| `/reportes` | Estadísticas y cuellos de botella (CSV / imprimir a PDF) |
| `/configuracion` | Usuarios del personal, roles y áreas (solo ADMIN) |
| `/consulta` | **Portal público** del ciudadano (código + DNI), con actualización en vivo |
| `/login` | Inicio de sesión del personal (todas las demás rutas lo requieren) |

### Autenticación y roles

1. En `backend/.env` defina `AUTH_SECRET` (cadena aleatoria larga) y `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
2. Ejecute `npm run db:seed` en `backend/`: crea el administrador inicial si no existe.
3. Ingrese en `/login` y cree el resto del personal desde **Configuración**.

| Rol | Permisos |
|---|---|
| `OPERADOR` | Bandeja, detalle, cambios de estado, corrección de clasificación, reportes |
| `ADMIN` | Todo lo anterior + usuarios, áreas y reentrenamiento del modelo |

Contraseñas con scrypt; sesión con token HMAC firmado (expira en `AUTH_TTL_HOURS`, 8 h por defecto).
Las acciones quedan en la bitácora de auditoría con el usuario que las realizó.

Estructura de `frontend/src`:

```
api/         cliente HTTP y Socket.IO (un módulo por recurso)
hooks/       estado de datos: useTramites, useNotificaciones, useRealtime, useAsync
context/     ToastContext (notificaciones emergentes)
components/  layout/ · common/ (DataTable, Drawer, badges…) · tramites/ · charts/
pages/       una página por ruta
utils/       adaptadores de la API, estadísticas y exportación CSV
```

## ml-service (Python, uv)

```bash
cd ml-service
uv sync
uv run ml-train      # entrena con el corpus sintético (+ data/training.csv si existe)
uv run ml-service    # API en http://127.0.0.1:8000  (docs: /docs)
```

Flujo: PDF → extracción de texto (PyMuPDF) → anonimización de DNI/RUC/correos/teléfonos →
normalización y stopwords → TF-IDF (1-2 gramas) →
- **Categoría** (LinearSVC calibrado): licencia_funcionamiento, licencia_edificacion, pago_tributos,
  registro_civil, queja_reclamo, acceso_informacion, emergencia_riesgo, programa_social.
- **Prioridad** (Regresión Logística + reglas de términos críticos y plazo legal) → puntaje 0-100.

Si la confianza es < 55 %, el trámite se marca para revisión manual. Las correcciones de los funcionarios
se guardan en `data/training.csv` y el modelo se reentrena con `POST /train`.

| Endpoint | Descripción |
|---|---|
| `POST /classify/pdf` | multipart `file` |
| `POST /classify/text` | `{ "texto": "..." }` |
| `POST /feedback` / `POST /train` | retroalimentación y reentrenamiento |
| `GET /categories`, `/metrics`, `/health` | |

## backend (Express)

```bash
cd backend
npm install
cp .env.example .env   # opcional
npm run dev
```

Todas las rutas requieren `Authorization: Bearer <token>` salvo `POST /api/auth/login`,
`GET /api/tramites/consulta` y `GET /api/health`.

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | `{ correo, contrasena }` → `{ token, usuario }` (10 intentos / 15 min por IP) |
| GET | `/api/auth/me` | usuario de la sesión |
| GET/POST/PATCH | `/api/usuarios`, `/api/usuarios/:id` | personal (ADMIN) |
| GET/PATCH | `/api/areas`, `/api/areas/:codigo` | áreas (PATCH solo ADMIN) |
| POST | `/api/tramites` | multipart: `archivo` (PDF), `nombre`, `dni`, `correo`, `telefono`, `descripcion`, `consentimiento=true` |
| POST | `/api/tramites/buscar-dni` | Consulta opcional del personal: `{ "dni": "44556677" }` devuelve nombres y apellidos |
| GET | `/api/tramites` | bandeja ordenada por vencidos → prioridad → antigüedad. Filtros: `estado, categoria, prioridad, area, q` |
| GET | `/api/tramites/consulta?codigo=&dni=` | consulta pública del ciudadano |
| GET | `/api/tramites/:id` · `/:id/archivo` | detalle / PDF |
| PATCH | `/api/tramites/:id/estado` | `{ estado, comentario }` (registrado → en_revision → observado/aprobado/rechazado → finalizado) |
| PATCH | `/api/tramites/:id/clasificacion` | corrección manual (retroalimenta el modelo) |
| GET | `/api/estadisticas` | KPIs y cuellos de botella por área |
| GET | `/api/notificaciones?codigo=` | historial de alertas |
| GET/POST | `/api/ml/categorias`, `/api/ml/metricas`, `/api/ml/clasificar`, `/api/ml/entrenar` | |

**Alertas en tiempo real (Socket.IO):**
- Ciudadano: `socket.emit("suscribir", { codigo, dni })` → recibe `notificacion`.
- Personal: `socket.emit("suscribir_staff", { token })` → recibe `tramite_actualizado`, `tramite_critico`.
- Correo electrónico si se configura SMTP en `.env`.

**Autocompletar por DNI:** configure `APIPERU_TOKEN` en `backend/.env` y reinicie el backend.
En **Nuevo trámite**, ingrese el DNI de 8 dígitos y pulse **Buscar DNI**. Solo se envía
el DNI a APIPERU; el token no se comparte con el frontend. Si la consulta no está
disponible, puede registrar el nombre completo manualmente.

## Protección de datos (Ley N.° 29733) y transparencia (Ley N.° 27806)
- Consentimiento explícito obligatorio al registrar.
- Los datos personales se anonimizan antes de entrar al modelo; el servicio ML no persiste los PDF.
- Los listados muestran el DNI enmascarado; la consulta pública exige código + DNI.
- Bitácora de auditoría en MySQL para accesos a archivos, reentrenamientos y cambios de estado.
- Helmet, CORS restringido, límite de tasa y de tamaño de archivo.

## Escalabilidad
El acceso a datos está aislado en `backend/src/repositories/` (MySQL). ml-service no tiene estado
(aparte del modelo serializado), así que se pueden levantar varias réplicas detrás de un balanceador.
