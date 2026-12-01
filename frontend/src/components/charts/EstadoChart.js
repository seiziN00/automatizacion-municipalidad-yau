import React from "react";
import { Doughnut } from "react-chartjs-2";
import "./setup";

const OPCIONES = {
  maintainAspectRatio: false,
  plugins: { legend: { position: "bottom" } }
};

function EstadoChart({ pendientes, finalizados }) {
  const data = {
    labels: ["Pendientes", "Finalizados"],
    datasets: [{
      data: [pendientes, finalizados],
      backgroundColor: ["#F59E0B", "#10B981"],
      borderWidth: 0
    }]
  };

  return (
    <div className="chart-container">
      <Doughnut data={data} options={OPCIONES} />
    </div>
  );
}

export default EstadoChart;
