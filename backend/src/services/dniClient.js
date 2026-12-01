const { apiperuToken } = require("../config");

const error = (status, message) => Object.assign(new Error(message), { status });

async function buscarDni(dni, token = apiperuToken) {
  if (typeof dni !== "string" || !/^\d{8}$/.test(dni)) {
    throw error(400, "El DNI debe tener 8 dígitos.");
  }
  if (!token) throw error(503, "La consulta de DNI no está configurada.");

  let respuesta;
  let resultado;
  try {
    respuesta = await fetch("https://api.apiperu.dev/dni", {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ dni }),
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    resultado = await respuesta.json();
  } catch {
    throw error(502, "No se pudo consultar el DNI en este momento.");
  }

  if (resultado?.success === false && resultado.code === "not_found") {
    throw error(404, "No se encontraron datos para ese DNI.");
  }

  const datos = resultado?.data;
  if (!respuesta.ok || resultado?.success !== true || datos?.numero !== dni ||
      typeof datos.nombres !== "string" || !datos.nombres.trim()) {
    throw error(502, "El servicio de consulta de DNI no devolvió datos válidos.");
  }

  return {
    nombres: datos.nombres.trim(),
    apellidos: [datos.apellido_paterno, datos.apellido_materno]
      .filter((parte) => typeof parte === "string" && parte.trim())
      .map((parte) => parte.trim())
      .join(" "),
  };
}

module.exports = { buscarDni };
