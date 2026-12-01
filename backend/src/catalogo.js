// Catálogos que la API necesita en MySQL. Fuente única para scripts/seed.js
// y para las rutas (mapeo estado de la API <-> etapa/estado de la BD).
// Las categorías y áreas reflejan ml-service/src/ml_service/dataset.py.

const SISTEMA = { correo: "sistema@muniyau.gob.pe", nombres: "Sistema", apellidos: "Automatizado" };

const ROLES = ["CIUDADANO", "OPERADOR", "ADMIN"];
const CANALES_INGRESO = ["PORTAL", "VENTANILLA"];
const CANALES_ALERTA = ["PORTAL_TIEMPO_REAL", "CORREO"];
const PRIORIDADES = [["ALTA", 1], ["MEDIA", 2], ["BAJA", 3]];
const TIPOS_DOCUMENTO = [
  ["SOLICITUD", "Solicitud"], ["ANEXO", "Anexo"], ["SUBSANACION", "Subsanación"], ["RESOLUCION", "Resolución"],
];
const MODELO = { nombre: "clasificador-nlp", version: "1", referencia: "ml-service/models" };

// Estados públicos (los 4 primeros los crea schema.sql).
const ESTADOS = [
  ["REGISTRADO", "Registrado"], ["EN_REVISION", "En revisión"], ["OBSERVADO", "Observado"],
  ["APROBADO", "Aprobado"], ["RECHAZADO", "Rechazado"], ["FINALIZADO", "Finalizado"],
];

// Flujo v1 común a todos los tipos de trámite. Código de etapa = código de estado.
const ETAPA_INICIAL = "REGISTRADO";
const ETAPAS_FINALES = ["RECHAZADO", "FINALIZADO"];
const TRANSICIONES = {
  REGISTRADO: ["EN_REVISION", "OBSERVADO", "RECHAZADO"],
  EN_REVISION: ["OBSERVADO", "APROBADO", "RECHAZADO"],
  OBSERVADO: ["EN_REVISION", "RECHAZADO"],
  APROBADO: ["FINALIZADO"],
  RECHAZADO: [],
  FINALIZADO: [],
};

const AREAS = [
  ["MESA_PARTES", "Mesa de Partes"],
  ["GDE", "Gerencia de Desarrollo Económico"],
  ["GDU", "Gerencia de Desarrollo Urbano"],
  ["GAT", "Gerencia de Administración Tributaria"],
  ["ORC", "Oficina de Registro Civil"],
  ["OAC", "Oficina de Atención al Ciudadano"],
  ["OT", "Oficina de Transparencia"],
  ["OGRD", "Oficina de Gestión del Riesgo de Desastres"],
  ["GDS", "Gerencia de Desarrollo Social"],
];

// codigo de tipo_tramite = categoría del clasificador.
const TIPOS_TRAMITE = [
  ["general", "Trámite general", "MESA_PARTES"],
  ["licencia_funcionamiento", "Licencia de funcionamiento", "GDE"],
  ["licencia_edificacion", "Licencia de edificación", "GDU"],
  ["pago_tributos", "Tributos municipales", "GAT"],
  ["registro_civil", "Registro civil", "ORC"],
  ["queja_reclamo", "Queja o reclamo", "OAC"],
  ["acceso_informacion", "Acceso a la información pública", "OT"],
  ["emergencia_riesgo", "Emergencia y gestión de riesgo", "OGRD"],
  ["programa_social", "Programa social", "GDS"],
];
const TIPO_POR_DEFECTO = "general";

/** Estado de la API ("en_revision") <-> código de etapa/estado en BD ("EN_REVISION"). */
const aEtapa = (estadoApi) => String(estadoApi).toUpperCase();
const aEstadoApi = (codigo) => String(codigo).toLowerCase();
const ESTADOS_API = ESTADOS.map(([c]) => aEstadoApi(c));

module.exports = {
  SISTEMA, ROLES, CANALES_INGRESO, CANALES_ALERTA, PRIORIDADES, TIPOS_DOCUMENTO, MODELO,
  ESTADOS, ETAPA_INICIAL, ETAPAS_FINALES, TRANSICIONES, AREAS, TIPOS_TRAMITE, TIPO_POR_DEFECTO,
  ESTADOS_API, aEtapa, aEstadoApi,
};
