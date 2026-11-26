import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import { PORT, CORS_ORIGIN, MODO, LITE } from './src/config/env.js';
import { iniciarStore } from './src/store/index.js';
import { ErrorHttp } from './src/utils/errores.js';
import authRoutes from './src/routes/authRoutes.js';
import userRoutes from './src/routes/userRoutes.js';
import productRoutes from './src/routes/productRoutes.js';
import orderRoutes from './src/routes/orderRoutes.js';
import configRoutes from './src/routes/configRoutes.js';
import insumoRoutes from './src/routes/insumoRoutes.js';
import produccionRoutes from './src/routes/produccionRoutes.js';
import { soloRutasLite } from './src/middleware/modoLite.js';
import { programarCorteDiario } from './src/services/produccion.js';

// 1) Primero la base. Si Mongo no conecta o el entorno es inseguro, el proceso termina:
//    nunca se sirve tráfico "sin base" (antes caía a modo memoria con todo abierto).
await iniciarStore();

const app = express();
app.set('trust proxy', 1); // detrás de Render/Nginx, req.ip es la IP real (limitador de login)
app.use(helmet());
// El front vive en Cloudflare Pages (otro dominio): solo esos orígenes pueden llamar a la API.
// CORS_ORIGIN es obligatorio en producción (lo valida src/config/env.js). Ej: https://brie-lite.pages.dev
app.use(cors({ origin: CORS_ORIGIN.length ? CORS_ORIGIN : false }));
app.use(express.json({ limit: '100kb' }));

// Este servidor es SOLO API: no sirve HTML. Render usa esta ruta para saber que el servicio está vivo.
app.get('/', (_req, res) => res.json({ ok: true, servicio: 'Sistema BRIE API', lite: LITE }));
app.get('/health', (_req, res) => res.json({ ok: true }));

if (LITE) app.use('/api', soloRutasLite); // lista blanca: lo demás ni existe
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/config', configRoutes);
app.use('/api/insumos', insumoRoutes);
app.use('/api/produccion', produccionRoutes);
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// Manejador de errores: los esperados salen con su código; los demás se loguean y NO filtran detalles.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof ErrorHttp) return res.status(err.status).json({ error: err.message });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Pedido demasiado grande' });
  if (err?.name === 'ValidationError' || err?.name === 'CastError') return res.status(400).json({ error: 'Datos inválidos' });
  if (err?.code === 11000) return res.status(409).json({ error: 'Ya existe un registro con ese valor' });
  console.error('❌', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

if (!LITE) programarCorteDiario(); // el corte automático corre solo en el sistema completo (dos procesos lo harían doble)
const server = app.listen(PORT, () => console.log(`Sistema BRIE escuchando en http://localhost:${PORT}  (persistencia: ${MODO}${LITE ? ', versión LITE' : ''})`));
export { app, server };
