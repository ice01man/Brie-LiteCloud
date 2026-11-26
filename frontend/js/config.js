// Dirección del backend (API en Render). Es el ÚNICO lugar donde se configura.
// Si cambiás el nombre del servicio en Render, cambiá solo esta línea.
// const API_PRODUCCION = "https://brieservices.onrender.com";
const API_PRODUCCION = "https://brie-lite.up.railway.app";

// Probando en tu máquina (localhost) usa el backend local.
const API_URL = ["localhost", "127.0.0.1"].includes(location.hostname)
  ? "http://localhost:3000"
  : API_PRODUCCION;
