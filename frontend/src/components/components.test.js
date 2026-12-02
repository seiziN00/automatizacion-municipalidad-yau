import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DataTable from "./common/DataTable";
import StatusBadge from "./common/StatusBadge";
import PriorityBadge from "./common/PriorityBadge";
import TramiteForm from "./tramites/TramiteForm";
import ClasificacionResultado from "./tramites/ClasificacionResultado";
import { ToastProvider } from "../context/ToastContext";
import { buscarDni } from "../api/tramites";

jest.mock("../api/tramites", () => ({ buscarDni: jest.fn() }));

const columnas = [{ titulo: "NOMBRE", render: (f) => f.nombre }];

test("ClasificacionResultado distingue un PDF digital de una respuesta sin PDF", () => {
  const resultado = { categoria: "licencia_funcionamiento", prioridad: { nivel: "baja" } };
  const { rerender } = render(<ClasificacionResultado resultado={resultado} />);
  expect(screen.queryByText("Páginas con OCR")).not.toBeInTheDocument();

  rerender(<ClasificacionResultado resultado={{ ...resultado, paginas: 2, paginas_ocr: 0 }} />);
  expect(screen.getByText("Páginas del PDF").nextElementSibling).toHaveTextContent("2");
  expect(screen.getByText("Páginas con OCR").nextElementSibling).toHaveTextContent("0");
});

test("DataTable muestra mensaje vacío", () => {
  render(<DataTable columnas={columnas} filas={[]} vacio="Nada aquí" />);
  expect(screen.getByText("Nada aquí")).toBeInTheDocument();
});

test("DataTable invoca onFilaClick con clic y Enter", () => {
  const onClick = jest.fn();
  render(<DataTable columnas={columnas} filas={[{ id: 1, nombre: "Ana" }]} onFilaClick={onClick} />);
  const fila = screen.getByText("Ana").closest("tr");
  fireEvent.click(fila);
  fireEvent.keyDown(fila, { key: "Enter" });
  expect(onClick).toHaveBeenCalledTimes(2);
});

test("StatusBadge expone el código para el color", () => {
  render(<StatusBadge codigo="rechazado">Rechazado</StatusBadge>);
  expect(screen.getByText("Rechazado")).toHaveAttribute("data-estado", "rechazado");
});

test("PriorityBadge muestra nivel y puntaje", () => {
  render(<PriorityBadge nivel="alta" puntaje={85} />);
  expect(screen.getByText(/Alta/)).toHaveAttribute("data-nivel", "alta");
  expect(screen.getByText("85")).toBeInTheDocument();
});

test("TramiteForm exige PDF o descripción sin llamar al backend", () => {
  const onRegistrar = jest.fn();
  render(
    <ToastProvider>
      <TramiteForm onRegistrar={onRegistrar} onCancelar={() => {}} />
    </ToastProvider>
  );
  fireEvent.change(screen.getByLabelText(/Nombre del ciudadano/), { target: { value: "Ana" } });
  fireEvent.change(screen.getByLabelText("DNI"), { target: { value: "12345678" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.submit(screen.getByRole("button", { name: "Guardar trámite" }).closest("form"));

  expect(screen.getByRole("alert")).toHaveTextContent("Adjunte un PDF o ingrese una descripción");
  expect(onRegistrar).not.toHaveBeenCalled();
});

test("TramiteForm filtra caracteres no numéricos del DNI", () => {
  render(
    <ToastProvider>
      <TramiteForm onRegistrar={jest.fn()} onCancelar={() => {}} />
    </ToastProvider>
  );
  const dni = screen.getByLabelText("DNI");
  fireEvent.change(dni, { target: { value: "12ab34" } });
  expect(dni).toHaveValue("1234");
});

test("Buscar DNI completa el nombre sin registrar y lo limpia al cambiar el DNI", async () => {
  buscarDni.mockResolvedValueOnce({ nombres: "JUAN CARLOS", apellidos: "PEREZ GARCIA" });
  const onRegistrar = jest.fn();
  render(<ToastProvider><TramiteForm onRegistrar={onRegistrar} /></ToastProvider>);
  const boton = screen.getByRole("button", { name: "Buscar DNI" });
  const dni = screen.getByLabelText("DNI");
  const nombre = screen.getByLabelText(/Nombre del ciudadano/);
  expect(boton).toBeDisabled();
  fireEvent.change(dni, { target: { value: "44556677" } });
  fireEvent.click(boton);
  await waitFor(() => expect(nombre).toHaveValue("JUAN CARLOS PEREZ GARCIA"));
  expect(buscarDni).toHaveBeenCalledWith("44556677");
  expect(onRegistrar).not.toHaveBeenCalled();
  fireEvent.change(dni, { target: { value: "44556678" } });
  expect(nombre).toHaveValue("");
});

test("Una consulta fallida conserva el nombre escrito manualmente", async () => {
  buscarDni.mockRejectedValueOnce(Object.assign(new Error("No se encontraron datos para ese DNI."), { status: 404 }));
  render(<ToastProvider><TramiteForm /></ToastProvider>);
  const nombre = screen.getByLabelText(/Nombre del ciudadano/);
  fireEvent.change(screen.getByLabelText("DNI"), { target: { value: "44556677" } });
  fireEvent.change(nombre, { target: { value: "Ana Torres" } });
  fireEvent.click(screen.getByRole("button", { name: "Buscar DNI" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No se encontraron datos");
  expect(nombre).toHaveValue("Ana Torres");
  expect(nombre).not.toHaveAttribute("readonly");
});
