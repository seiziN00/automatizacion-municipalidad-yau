const assert = require("node:assert/strict");
const { test } = require("node:test");
const { buscarDni } = require("./dniClient");

test("requests one DNI and returns only names and surnames", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({ success: true, data: {
      numero: "04556677", nombres: " JUAN CARLOS ", apellido_paterno: "PEREZ",
      apellido_materno: "GARCIA", codigo_verificacion: 3,
    } }),
  }));
  assert.deepEqual(await buscarDni("04556677", "test-token"), {
    nombres: "JUAN CARLOS", apellidos: "PEREZ GARCIA",
  });
  const [url, options] = fetchMock.mock.calls[0].arguments;
  assert.equal(url, "https://api.apiperu.dev/dni");
  assert.equal(options.method, "POST");
  assert.equal(options.headers.Authorization, "Bearer test-token");
  assert.deepEqual(JSON.parse(options.body), { dni: "04556677" });
});

test("rejects invalid DNI and missing configuration without calling the provider", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch");
  await assert.rejects(buscarDni(44556677, "test-token"), { status: 400 });
  await assert.rejects(buscarDni("44556677", ""), { status: 503 });
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("handles not-found results and rejects mismatched records", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({ success: true, data: { numero: "12345678", nombres: "ANA" } }),
  }));
  fetchMock.mock.mockImplementationOnce(async () => ({
    ok: false, json: async () => ({ success: false, code: "not_found" }),
  }));
  await assert.rejects(buscarDni("44556677", "test-token"), { status: 404 });
  await assert.rejects(buscarDni("44556677", "test-token"), { status: 502 });
});
