import React from "react";
import { Bar } from "react-chartjs-2";
import "./setup";

const OPCIONES = {
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
};

// porArea: { [area]: cantidad }
function AreaChart({ porArea }) {
  const data = {
    labels: Object.keys(porArea),
    datasets: [{
      label: "Trámites registrados",
      data: Object.values(porArea),
      backgroundColor: "#2563EB",
      borderRadius: 7
    }]
  };

  return (
    <div className="chart-container">
      <Bar data={data} options={OPCIONES} />
    </div>
  );
}

export default AreaChart;
