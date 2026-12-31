import express from 'express';
import {
  SESSION_COOKIE,
  cookieOptionsFor,
  createSession,
  createUser,
  destroySession,
  destroyUserSessions,
  hashPassword,
  requireAuth,
  verifyPassword,
} from '../auth.js';
import { getSetting, nowIso, q, uid } from '../db.js';
import { audit } from '../audit.js';

const router = express.Router();

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    preferences: (() => {
      try {
        return JSON.parse(user.preferences || '{}');
      } catch {
        return {};
      }
    })(),
    createdAt: user.created_at ?? user.createdAt,
    lastLoginAt: user.last_login_at ?? user.lastLoginAt,
  };
}

router.post('/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi.' });

  const row = q.get('SELECT * FROM users WHERE email = ?', email);
  if (!row || !verifyPassword(password, row.password_salt, row.password_hash)) {
    return res.status(401).json({ error: 'Email atau password salah.' });
  }
  if (row.status !== 'active') {
    return res.status(403).json({ error: 'Akun ini dinonaktifkan. Hubungi admin.' });
  }

  q.run('UPDATE users SET last_login_at = ? WHERE id = ?', nowIso(), row.id);
  const { token } = createSession(row.id, req.headers['user-agent']);
  res.cookie(SESSION_COOKIE, token, cookieOptionsFor(req));
  req.user = publicUser({ ...row, last_login_at: nowIso() });
  audit(req, 'auth.login', row.email);
  res.json({ user: req.user });
});

router.post('/logout', (req, res) => {
  destroySession(req.sessionToken);
  res.clearCookie(SESSION_COOKIE, { path: '/' });
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user ?? null, general: getSetting('general'), brands: q.all('SELECT id, name FROM brand_presets ORDER BY name') });
});

router.post('/register', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const name = String(req.body?.name ?? '').trim();
  const password = String(req.body?.password ?? '');

  try {
    const general = getSetting('general');
    if (!general.allowRegistration) {
      return res.status(403).json({ error: 'Pendaftaran ditutup. Minta admin membuatkan akun.' });
    }
    if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Email tidak valid.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });

    const user = createUser({ email, name, password, role: 'user' });
    const { token } = createSession(user.id, req.headers['user-agent']);
    res.cookie(SESSION_COOKIE, token, cookieOptionsFor(req));
    req.user = user;
    audit(req, 'auth.register', user.email);
    return res.status(201).json({ user });
  } catch (error) {
    const message = String(error?.message ?? '');
    if (/sudah terdaftar|UNIQUE constraint/i.test(message)) {
      return res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk atau pakai email lain.' });
    }
    if (/tidak valid|minimal/i.test(message)) {
      return res.status(400).json({ error: message });
    }
    if (/SQLITE_BUSY|database is locked/i.test(message)) {
      return res.status(503).json({ error: 'Database sedang sibuk. Coba lagi beberapa detik.' });
    }
    console.error('[register]', error);
    try {
      q.run(
        'INSERT INTO server_errors (id, method, path, status, message, stack, user_id, actor_email, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        uid(), 'POST', '/api/auth/register', 500, message,
        String(error?.stack ?? '').slice(0, 4000), null, email || null,
        JSON.stringify({ name }).slice(0, 500), nowIso(),
      );
    } catch (logError) {
      console.error('[register] gagal mencatat error', logError);
    }
    return res.status(500).json({ error: 'Pendaftaran gagal karena kesalahan server.', detail: message.slice(0, 200) });
  }
});

router.patch('/profile', requireAuth, (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'Nama tidak boleh kosong.' });
  q.run('UPDATE users SET name = ? WHERE id = ?', name.slice(0, 80), req.user.id);
  audit(req, 'auth.profile.update', req.user.email);
  res.json({ user: { ...req.user, name: name.slice(0, 80) } });
});

router.patch('/preferences', requireAuth, (req, res) => {
  const allowed = ['defaultVoice', 'defaultMode', 'captionSuffix', 'autosave', 'reduceMotion'];
  const current = (() => {
    try {
      return JSON.parse(q.get('SELECT preferences FROM users WHERE id = ?', req.user.id)?.preferences || '{}');
    } catch {
      return {};
    }
  })();
  const next = { ...current };
  for (const key of allowed) {
    if (req.body?.[key] !== undefined) next[key] = req.body[key];
  }
  q.run('UPDATE users SET preferences = ? WHERE id = ?', JSON.stringify(next), req.user.id);
  audit(req, 'auth.preferences.update', req.user.email, next);
  res.json({ preferences: next });
});

router.post('/password', requireAuth, (req, res) => {
  const currentPassword = String(req.body?.currentPassword ?? '');
  const newPassword = String(req.body?.newPassword ?? '');
  if (newPassword.length < 8) return res.status(400).json({ error: 'Password baru minimal 8 karakter.' });
  const row = q.get('SELECT * FROM users WHERE id = ?', req.user.id);
  if (!verifyPassword(currentPassword, row.password_salt, row.password_hash)) {
    return res.status(400).json({ error: 'Password lama tidak cocok.' });
  }
  const { salt, hash } = hashPassword(newPassword);
  q.run('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', hash, salt, req.user.id);
  destroyUserSessions(req.user.id, req.sessionToken);
  audit(req, 'auth.password.change', req.user.email);
  res.json({ ok: true });
});

export default router;
