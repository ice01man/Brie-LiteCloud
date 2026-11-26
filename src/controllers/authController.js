import bcrypt from 'bcryptjs';
import { db } from '../store/index.js';
import { firmarToken } from '../middleware/auth.js';
import { LITE } from '../config/env.js';
import { badRequest, noAutorizado } from '../utils/errores.js';
import { comparar, crearUsuario, actualizarUsuario, publico } from '../services/usuarios.js';

const HASH_FALSO = bcrypt.hashSync('no-es-una-clave', 10); // para igualar tiempos cuando el email no existe

// El token viaja en el body y el front lo guarda en localStorage (header Authorization: Bearer).
// Ya no se usa cookie: el front está en otro dominio (Cloudflare) y las páginas son estáticas.

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};
  // Tienen que ser texto: si llega un objeto ({"$ne": ""}) se rechaza (inyección NoSQL).
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw badRequest('Faltan credenciales.');
  }
  const u = await db.users.findOne({ email: email.trim().toLowerCase() });
  const ok = await comparar(password, u?.passwordHash ?? HASH_FALSO);
  if (!u || !ok || u.activo === false) throw noAutorizado('Credenciales inválidas');
  if (LITE && u.rol === 'admin') throw noAutorizado('Esta cuenta no puede ingresar por esta dirección.'); // el admin entra solo por el panel completo
  const token = firmarToken(u);
  res.json({ token, user: publico(u) });
};

// Alta pública: crea SIEMPRE un cliente (el rol no se puede elegir desde acá).
export const register = async (req, res) => {
  const { nombre, email, password, direccion, telefono } = req.body ?? {};
  const u = await crearUsuario({ nombre, email, password, rol: 'cliente', direccion, telefono });
  const token = firmarToken({ _id: u._id, rol: u.rol, email: u.email });
  res.status(201).json({ token, user: u });
};

export const logout = (_req, res) => {
  res.json({ ok: true });
};

export const me = async (req, res) => {
  res.json(publico(await db.users.get(req.usuario.id)));
};

// El propio usuario edita nombre/dirección/teléfono/contraseña (nunca su rol).
export const updateMe = async (req, res) => {
  const { nombre, direccion, telefono, password } = req.body ?? {};
  res.json(await actualizarUsuario(req.usuario.id, { nombre, direccion, telefono, password }, { esAdmin: false }));
};
