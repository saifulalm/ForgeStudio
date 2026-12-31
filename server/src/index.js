// Import pertama: memuat .env sebelum modul lain dievaluasi, karena
// services/ai.js membaca process.env (OPENAI_API_KEY dll.) pada waktu impor.
import './env.js';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { Server } from 'socket.io';
import { SESSION_COOKIE, attachUser, purgeExpiredSessions, userForToken } from './auth.js';
import { ROOT_DIR, WORKSPACE_DIR, getSetting, q } from './db.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import settingsRoutes from './routes/settings.js';
import adminRoutes from './routes/admin.js';
import socialRoutes from './routes/social.js';

const PORT = Number(process.env.PORT || 3005);
const app = express();
const server = http.createServer(app);

// Origin yang diizinkan. Default hanya localhost (dev), production memakai
// env CORS_ORIGINS (domain sendiri) sehingga API tidak menolak Origin
// dari domain publik. Absentya env -> hanya localhost, tetap aman.
const allowedOrigins = (process.env.CORS_ORIGINS ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);
const devOrigins = ['http://localhost:3006', 'http://127.0.0.1:3006'];
const corsOrigins = allowedOrigins.length > 0 ? allowedOrigins : devOrigins;

const io = new Server(server, {
  cors: { origin: corsOrigins, credentials: true },
});

app.locals.io = io;
app.disable('x-powered-by');
// Di belakang proxy nginx: trusts X-Forwarded-Proto/For untuk req.secure & req.ip.
app.set('trust proxy', true);
app.use(cors({ origin: corsOrigins, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(attachUser);

fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
app.use('/media', express.static(WORKSPACE_DIR, { fallthrough: true, maxAge: '1h' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, app: getSetting('general').appName, time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/social', socialRoutes);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));

const webDist = path.join(ROOT_DIR, 'web', 'dist');
if (fs.existsSync(path.join(webDist, 'index.html'))) {
  app.use(
    express.static(webDist, {
      index: false,
      etag: true,
      maxAge: 0,
      setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache'),
    }),
  );
  app.get(/^(?!\/api|\/media|\/socket\.io).*/, (_req, res) => {
    let html;
    try {
      html = fs.readFileSync(path.join(webDist, 'index.html'), 'utf8');
    } catch {
      return res.status(503).send('UI belum dibangun.');
    }
    let version = '0';
    try {
      version = String(Math.round(fs.statSync(path.join(webDist, 'assets', 'app.js')).mtimeMs));
    } catch {
      version = String(Date.now());
    }
    html = html.replace(/(\/assets\/[^"'?]+\.(?:js|css))/g, `$1?v=${version}`);
    return res.set('Cache-Control', 'no-cache').type('html').send(html);
  });
  console.log('Menyalin UI produksi dari web/dist');
}

app.use((error, req, res, _next) => {
  console.error('[api]', error);
  const status = error.status || (error.name === 'MulterError' ? 400 : 500);
  if (status >= 500) {
    try {
      q.run(
        'INSERT INTO server_errors (id, method, path, status, message, stack, user_id, actor_email, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        crypto.randomUUID(),
        req.method,
        req.originalUrl,
        status,
        error.message || 'unknown error',
        String(error.stack || '').slice(0, 4000),
        req.user?.id ?? null,
        req.user?.email ?? null,
        JSON.stringify(req.body ?? {}).slice(0, 4000),
        new Date().toISOString(),
      );
    } catch (logError) {
      console.error('[errors] gagal mencatat error', logError);
    }
  }
  res.status(status).json({ error: error.message || 'Terjadi kesalahan di server.' });
});

function parseCookie(header = '') {
  return header.split(';').reduce((acc, part) => {
    const index = part.indexOf('=');
    if (index > -1) acc[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim());
    return acc;
  }, {});
}

io.use((socket, next) => {
  const cookies = parseCookie(socket.handshake.headers.cookie);
  const user = userForToken(cookies[SESSION_COOKIE]);
  if (!user) return next(new Error('unauthorized'));
  socket.user = user;
  next();
});

io.on('connection', (socket) => {
  socket.join(`user:${socket.user.id}`);
  if (socket.user.role === 'admin') socket.join('admins');
  socket.on('project:watch', (projectId) => {
    if (typeof projectId !== 'string') return;
    const owned = q.get('SELECT id FROM projects WHERE id = ? AND user_id = ?', projectId, socket.user.id);
    if (owned || socket.user.role === 'admin') socket.join(`project:${projectId}`);
  });
});

purgeExpiredSessions();
setInterval(purgeExpiredSessions, 60 * 60 * 1000).unref();

server.listen(PORT, () => {
  console.log(`Saiful Studio API berjalan di http://localhost:${PORT}`);
  console.log(`Media: http://localhost:${PORT}/media`);
});

process.on('SIGINT', () => {
  server.close(() => process.exit(0));
});
