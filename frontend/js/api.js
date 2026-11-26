// Cliente API. El front está en Cloudflare Pages y la API en Render (otro dominio).
// La dirección de la API sale de js/config.js (API_URL).

function getToken() { return localStorage.getItem("sb_token"); }
function getUsuario() {
  try { return JSON.parse(localStorage.getItem("sb_user") || "null"); } catch { return null; }
}
function setSesion(token, user) {
  localStorage.setItem("sb_token", token);
  localStorage.setItem("sb_user", JSON.stringify(user));
}
function borrarSesion() {
  localStorage.removeItem("sb_token");
  localStorage.removeItem("sb_user");
}

/** fetch envuelto: agrega el Bearer token y tira el mensaje de error del backend. */
async function api(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}/api${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* sin cuerpo */ }
  // Sesión vencida (o usuario desactivado): se limpia y se vuelve al login.
  if (res.status === 401 && token && !path.startsWith("/auth/login")) {
    borrarSesion();
    location.href = "login.html?expirada=1";
    throw new Error("Tu sesión venció. Ingresá de nuevo.");
  }
  if (!res.ok) throw new Error(data?.error || data?.message || "Ocurrió un error. Probá de nuevo.");
  return data;
}

const apiGet = (path) => api(path);
const apiPost = (path, body) => api(path, { method: "POST", body });
const apiPut = (path, body) => api(path, { method: "PUT", body });
const apiPatch = (path, body) => api(path, { method: "PATCH", body });
const apiDelete = (path) => api(path, { method: "DELETE" });

/** Exige sesión con alguno de los roles dados; si no hay, redirige a login.html.
 *  (Es solo comodidad de pantalla: la seguridad real la aplica el servidor en cada /api.) */
function requireRol(...roles) {
  const usuario = getUsuario();
  if (!usuario || !getToken() || (roles.length && !roles.includes(usuario.role))) {
    location.href = "login.html";
    return null;
  }
  return usuario;
}

async function logout() {
  borrarSesion();
  localStorage.removeItem("sb_cart");
  try { await apiPost("/auth/logout"); } catch { /* si falla, igual ya borramos el localStorage */ }
  location.href = "login.html";
}

/** A qué página va cada rol después de loguearse.
 *  (Las cuentas admin no pueden entrar a la versión Lite: el servidor las rechaza.) */
function destinoPorRol(role) {
  return { produccion: "cocina.html", user: "cocina.html", reparto: "reparto.html", cliente: "pedir.html" }[role] ?? "index.html";
}
