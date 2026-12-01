import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider, iniciales, nombreCompleto } from "./AuthContext";
import RutaProtegida from "../components/layout/RutaProtegida";

test("nombreCompleto e iniciales", () => {
  const u = { nombres: "Luis", apellidos: "Tello Arteaga", correo: "l@x.pe" };
  expect(nombreCompleto(u)).toBe("Luis Tello Arteaga");
  expect(iniciales(u)).toBe("LT");
  expect(iniciales(null)).toBe("?");
});

test("RutaProtegida redirige a /login sin sesión", () => {
  sessionStorage.clear();
  render(
    <MemoryRouter initialEntries={["/reportes"]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<p>Pantalla de login</p>} />
          <Route path="/*" element={<RutaProtegida><p>Privado</p></RutaProtegida>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
  expect(screen.getByText("Pantalla de login")).toBeInTheDocument();
  expect(screen.queryByText("Privado")).not.toBeInTheDocument();
});
