import express from 'express';
import {
  SESSION_COOKIE,
  cookieOptions,
  createSession,
  createUser,
  destroySession,
  destroyUserSessions,
  hashPassword,
  requireAuth,
  verifyPassword,
} from '../auth.js';
import { getSetting, nowIso, q } from '../db.js';
import { audit } from '../audit.js';

const router = express.Router();

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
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
  res.cookie(SESSION_COOKIE, token, cookieOptions);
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
  const general = getSetting('general');
  if (!general.allowRegistration) {
    return res.status(403).json({ error: 'Pendaftaran ditutup. Minta admin membuatkan akun.' });
  }
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const name = String(req.body?.name ?? '').trim();
  const password = String(req.body?.password ?? '');
  if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });

  try {
    const user = createUser({ email, name, password, role: 'user' });
    const { token } = createSession(user.id, req.headers['user-agent']);
    res.cookie(SESSION_COOKIE, token, cookieOptions);
    req.user = user;
    audit(req, 'auth.register', user.email);
    res.status(201).json({ user });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.patch('/profile', requireAuth, (req, res) => {
  const name = String(req.body?.name ?? '').trim();
  if (!name) return res.status(400).json({ error: 'Nama tidak boleh kosong.' });
  q.run('UPDATE users SET name = ? WHERE id = ?', name.slice(0, 80), req.user.id);
  audit(req, 'auth.profile.update', req.user.email);
  res.json({ user: { ...req.user, name: name.slice(0, 80) } });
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
