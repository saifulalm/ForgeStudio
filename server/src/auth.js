import crypto from 'node:crypto';
import { q, nowIso, uid } from './db.js';

export const SESSION_COOKIE = 'sf_session';
const SESSION_DAYS = 7;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, hash) {
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

export function createSession(userId, userAgent = '') {
  const token = crypto.randomBytes(32).toString('hex');
  const created = new Date();
  const expires = new Date(created.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  q.run(
    'INSERT INTO sessions (token, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)',
    token,
    userId,
    created.toISOString(),
    expires.toISOString(),
    String(userAgent).slice(0, 300),
  );
  return { token, expires };
}

export function destroySession(token) {
  if (token) q.run('DELETE FROM sessions WHERE token = ?', token);
}

export function destroyUserSessions(userId, exceptToken = null) {
  if (exceptToken) {
    q.run('DELETE FROM sessions WHERE user_id = ? AND token != ?', userId, exceptToken);
  } else {
    q.run('DELETE FROM sessions WHERE user_id = ?', userId);
  }
}

export function purgeExpiredSessions() {
  q.run('DELETE FROM sessions WHERE expires_at < ?', nowIso());
}

export function userForToken(token) {
  if (!token) return null;
  const row = q.get(
    `SELECT u.id, u.email, u.name, u.role, u.status, u.preferences, u.brand_preset_id, u.created_at, u.last_login_at, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    token,
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    destroySession(token);
    return null;
  }
  if (row.status !== 'active') return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    status: row.status,
    preferences: (() => {
      try {
        return JSON.parse(row.preferences || '{}');
      } catch {
        return {};
      }
    })(),
    brandPresetId: row.brand_preset_id ?? '',
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
  };
}

export function attachUser(req, _res, next) {
  req.sessionToken = req.cookies?.[SESSION_COOKIE] ?? null;
  req.user = userForToken(req.sessionToken);
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Silakan login terlebih dahulu.' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Hanya admin yang bisa mengakses ini.' });
  next();
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
  path: '/',
};

/**
 * Opsi cookie sesi untuk request tertentu.
 *
 * Atribut `secure` ditentukan dari skema yang benar-benar dipakai klien:
 * di produksi app berada di belakang proxy nginx yang menyertakan
 * `X-Forwarded-Proto`. Tanpa ini cookie sesi bisa terkirim lewat HTTP
 * dan login di domain tanpa TLS akan gagal total.
 */
export function cookieOptionsFor(req) {
  const forwarded = String(req?.headers?.['x-forwarded-proto'] ?? '').split(',')[0].trim();
  const scheme = forwarded || req?.secure || req?.protocol;
  const isHttps = scheme === 'https';
  const force = process.env.COOKIE_SECURE === 'true' || process.env.FORCE_HTTPS_COOKIE === 'true';
  return {
    ...cookieOptions,
    secure: isHttps || force,
  };
}

export function createUser({ email, name, password, role = 'user' }) {
  const normalized = String(email).trim().toLowerCase();
  if (!normalized.includes('@')) throw new Error('Email tidak valid.');
  if (String(password).length < 8) throw new Error('Password minimal 8 karakter.');
  if (q.get('SELECT id FROM users WHERE email = ?', normalized)) {
    throw new Error('Email sudah terdaftar.');
  }
  const { salt, hash } = hashPassword(password);
  const id = uid();
  q.run(
    'INSERT INTO users (id, email, name, password_hash, password_salt, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    normalized,
    String(name).trim() || normalized.split('@')[0],
    hash,
    salt,
    role === 'admin' ? 'admin' : 'user',
    'active',
    nowIso(),
  );
  const created = q.get('SELECT * FROM users WHERE id = ?', id);
  return {
    id: created.id,
    email: created.email,
    name: created.name,
    role: created.role,
    status: created.status,
    createdAt: created.created_at,
    lastLoginAt: created.last_login_at,
  };
}
