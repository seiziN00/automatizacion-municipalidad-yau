import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement
} from "chart.js";

// Registro único de los elementos de Chart.js usados en la aplicación.
ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement);
