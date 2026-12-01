import { aVista, calcularEstadisticas, etiqueta, porcentaje } from "./tramites";
import { aCSV } from "./exportar";

const api = (over = {}) => ({
  id: "1",
  codigo: "TR-1",
  ciudadano: { nombre: "Ana", dni: "****5678" },
  categoria: "licencia_funcionamiento",
  areaDestino: "Desarrollo Económico",
  fechaRegistro: "2026-11-01T10:00:00.000Z",
  fechaLimite: "2099-01-01T00:00:00.000Z",
  estado: "registrado",
  prioridad: { nivel: "alta", puntaje: 80 },
  confianza: 0.42,
  requiereRevisionManual: true,
  ...over
});

test("etiqueta convierte códigos a texto legible", () => {
  expect(etiqueta("pago_tributos")).toBe("Pago tributos");
  expect(etiqueta(undefined)).toBe("");
});

test("porcentaje formatea confianza", () => {
  expect(porcentaje(0.876)).toBe("88%");
  expect(porcentaje(null)).toBe("—");
});

test("aVista adapta la respuesta de la API", () => {
  const v = aVista(api());
  expect(v).toMatchObject({
    codigo: "TR-1",
    ciudadano: "Ana",
    dniMasked: "****5678",
    tipo: "Licencia funcionamiento",
    estado: "Registrado",
    prioridad: "alta",
    puntaje: 80,
    revision: true,
    vencido: false
  });
});

test("aVista marca vencidos solo si el trámite sigue abierto", () => {
  expect(aVista(api({ fechaLimite: "2000-01-01T00:00:00Z" })).vencido).toBe(true);
  expect(aVista(api({ fechaLimite: "2000-01-01T00:00:00Z", estado: "finalizado" })).vencido).toBe(false);
});

test("calcularEstadisticas cuenta pendientes, críticos y áreas", () => {
  const lista = [
    aVista(api()),
    aVista(api({ id: "2", estado: "finalizado", prioridad: { nivel: "alta" } })),
    aVista(api({ id: "3", areaDestino: "Rentas", prioridad: { nivel: "baja" }, requiereRevisionManual: false }))
  ];
  const e = calcularEstadisticas(lista);
  expect(e.total).toBe(3);
  expect(e.pendientes).toBe(2);
  expect(e.finalizados).toBe(1);
  expect(e.prioridadAlta).toBe(1);
  expect(e.revision).toBe(1);
  expect(e.porArea).toEqual({ "Desarrollo Económico": 2, Rentas: 1 });
});

test("aCSV escapa separadores y comillas", () => {
  const csv = aCSV(
    [{ titulo: "A", valor: (f) => f.a }, { titulo: "B", valor: (f) => f.b }],
    [{ a: 'x;y', b: 'di "hola"' }]
  );
  expect(csv).toBe('A;B\r\n"x;y";"di ""hola"""');
});
