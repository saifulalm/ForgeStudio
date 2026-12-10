import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { DB_PATH, PROJECTS_DIR, getBrandPreset, getBrandPresets, getSetting, mapProject, nowIso, parseJson, q } from '../db.js';
import { hashPassword, requireAdmin } from '../auth.js';
import { audit } from '../audit.js';
import { runProcess } from '../services/tts.js';

const router = express.Router();
router.use(requireAdmin);

function dirSize(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += dirSize(full);
    else {
      try { total += fs.statSync(full).size; } catch { /* file hilang saat dibaca */ }
    }
  }
  return total;
}

function count(sql, ...params) {
  return Number(q.get(sql, ...params)?.total ?? 0);
}

router.get('/stats', (_req, res) => {
  const projectByStatus = q.all('SELECT status, COUNT(*) AS total FROM projects GROUP BY status');
  const jobByStatus = q.all('SELECT status, COUNT(*) AS total FROM render_jobs GROUP BY status');
  res.json({
    users: {
      total: count('SELECT COUNT(*) AS total FROM users'),
      admins: count("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'"),
      active: count("SELECT COUNT(*) AS total FROM users WHERE status = 'active'"),
    },
    projects: {
      total: count('SELECT COUNT(*) AS total FROM projects'),
      byStatus: Object.fromEntries(projectByStatus.map((row) => [row.status, Number(row.total)])),
    },
    jobs: {
      total: count('SELECT COUNT(*) AS total FROM render_jobs'),
      byStatus: Object.fromEntries(jobByStatus.map((row) => [row.status, Number(row.total)])),
    },
    social: {
      accounts: count('SELECT COUNT(*) AS total FROM social_accounts'),
      posts: count('SELECT COUNT(*) AS total FROM social_posts'),
      published: count("SELECT COUNT(*) AS total FROM social_posts WHERE status = 'published'"),
      failed: count("SELECT COUNT(*) AS total FROM social_posts WHERE status = 'failed'"),
      errors: count('SELECT COUNT(*) AS total FROM server_errors'),
    },
    storage: {
      projectsBytes: dirSize(PROJECTS_DIR),
      dbBytes: fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0,
    },
    recent: q.all('SELECT id, action, actor_email, target, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 8'),
    recentProjects: q.all(
      `SELECT p.id, p.title, p.status, p.created_at, u.email AS owner_email
       FROM projects p JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC LIMIT 5`,
    ),
  });
});

function resolveUserPreset(value) {
  const presets = getBrandPresets();
  if (!presets.length) return null;
  if (value === null || value === '') return null;
  if (value) {
    const found = getBrandPreset(String(value));
    if (found) return found;
  }
  return presets.find((preset) => preset.isDefault) ?? presets[0] ?? null;
}

router.get('/users', (_req, res) => {
  const rows = q.all(
    `SELECT u.id, u.email, u.name, u.role, u.status, u.created_at, u.last_login_at, u.brand_preset_id,
       (SELECT COUNT(*) FROM projects p WHERE p.user_id = u.id) AS project_count,
       bp.name AS brand_preset_name
     FROM users u
     LEFT JOIN brand_presets bp ON bp.id = u.brand_preset_id
     ORDER BY u.created_at ASC`,
  );
  res.json({
    users: rows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      status: row.status,
      brandPresetId: row.brand_preset_id ?? '',
      brandPresetName: row.brand_preset_name ?? '',
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      projectCount: Number(row.project_count),
    })),
  });
});

router.post('/users', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const name = String(req.body?.name ?? '').trim();
  const password = String(req.body?.password ?? '');
  const role = req.body?.role === 'admin' ? 'admin' : 'user';
  if (!email || !password) return res.status(400).json({ error: 'Email dan password wajib diisi.' });
  if (password.length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });
  if (q.get('SELECT id FROM users WHERE email = ?', email)) {
    return res.status(409).json({ error: 'Email sudah terdaftar.' });
  }
  const preset = resolveUserPreset(req.body?.brandPresetId);
  const { salt, hash } = hashPassword(password);
  const id = crypto.randomUUID();
  q.run(
    'INSERT INTO users (id, email, name, password_hash, password_salt, role, status, brand_preset_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id,
    email,
    name || email.split('@')[0],
    hash,
    salt,
    role,
    'active',
    preset?.id ?? null,
    nowIso(),
  );
  audit(req, 'admin.user.create', email, { role, brandPreset: preset?.name ?? null });
  res.status(201).json({ ok: true, id, brandPresetId: preset?.id ?? null });
});

router.put('/users/:id', (req, res) => {
  const target = q.get('SELECT * FROM users WHERE id = ?', req.params.id);
  if (!target) return res.status(404).json({ error: 'User tidak ditemukan.' });

  const nextRole = req.body?.role === 'admin' ? 'admin' : 'user';
  const nextStatus = req.body?.status === 'disabled' ? 'disabled' : 'active';
  const nextName = String(req.body?.name ?? target.name).trim().slice(0, 80) || target.name;
  const nextPreset = resolveUserPreset(Object.prototype.hasOwnProperty.call(req.body ?? {}, 'brandPresetId') ? req.body.brandPresetId : target.brand_preset_id);

  if (target.id === req.user.id && (nextRole !== 'admin' || nextStatus !== 'active')) {
    return res.status(400).json({ error: 'Tidak bisa menurunkan atau menonaktifkan akun sendiri.' });
  }
  if (target.role === 'admin' && (nextRole !== 'admin' || nextStatus !== 'active')) {
    const admins = count("SELECT COUNT(*) AS total FROM users WHERE role = 'admin' AND status = 'active'");
    if (admins <= 1) return res.status(400).json({ error: 'Harus ada minimal satu admin aktif.' });
  }

  q.run('UPDATE users SET name = ?, role = ?, status = ?, brand_preset_id = ? WHERE id = ?', nextName, nextRole, nextStatus, nextPreset?.id ?? null, target.id);
  if (nextStatus === 'disabled') q.run('DELETE FROM sessions WHERE user_id = ?', target.id);
  audit(req, 'admin.user.update', target.email, { role: nextRole, status: nextStatus, brandPreset: nextPreset?.name ?? null });
  res.json({ ok: true, brandPresetId: nextPreset?.id ?? null });
});

router.post('/users/:id/password', (req, res) => {
  const target = q.get('SELECT * FROM users WHERE id = ?', req.params.id);
  if (!target) return res.status(404).json({ error: 'User tidak ditemukan.' });
  const password = String(req.body?.password ?? '');
  if (password.length < 8) return res.status(400).json({ error: 'Password minimal 8 karakter.' });
  const { salt, hash } = hashPassword(password);
  q.run('UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?', hash, salt, target.id);
  q.run('DELETE FROM sessions WHERE user_id = ?', target.id);
  audit(req, 'admin.user.password', target.email);
  res.json({ ok: true });
});

router.delete('/users/:id', (req, res) => {
  const target = q.get('SELECT * FROM users WHERE id = ?', req.params.id);
  if (!target) return res.status(404).json({ error: 'User tidak ditemukan.' });
  if (target.id === req.user.id) return res.status(400).json({ error: 'Tidak bisa menghapus akun sendiri.' });
  if (target.role === 'admin') {
    const admins = count("SELECT COUNT(*) AS total FROM users WHERE role = 'admin'");
    if (admins <= 1) return res.status(400).json({ error: 'Harus ada minimal satu admin.' });
  }

  const projects = q.all('SELECT id FROM projects WHERE user_id = ?', target.id);
  for (const project of projects) {
    q.run('DELETE FROM render_jobs WHERE project_id = ?', project.id);
    fs.rmSync(path.join(PROJECTS_DIR, project.id), { recursive: true, force: true });
  }
  q.run('DELETE FROM projects WHERE user_id = ?', target.id);
  q.run('DELETE FROM sessions WHERE user_id = ?', target.id);
  q.run('DELETE FROM users WHERE id = ?', target.id);
  audit(req, 'admin.user.delete', target.email, { projects: projects.length });
  res.json({ ok: true });
});

router.get('/projects', (_req, res) => {
  const rows = q.all(
    `SELECT p.*, u.email AS owner_email, u.name AS owner_name FROM projects p
     JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC`,
  );
  res.json({ projects: rows.map((row) => mapProject(row, { includeOwner: true })) });
});

router.delete('/projects/:id', (req, res) => {
  const target = q.get('SELECT * FROM projects WHERE id = ?', req.params.id);
  if (!target) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  q.run('DELETE FROM render_jobs WHERE project_id = ?', target.id);
  q.run('DELETE FROM projects WHERE id = ?', target.id);
  fs.rmSync(path.join(PROJECTS_DIR, target.id), { recursive: true, force: true });
  audit(req, 'admin.project.delete', target.id, { title: target.title });
  res.json({ ok: true });
});

router.get('/jobs', (_req, res) => {
  const rows = q.all(
    `SELECT j.*, p.title, u.email AS owner_email FROM render_jobs j
     LEFT JOIN projects p ON p.id = j.project_id
     LEFT JOIN users u ON u.id = j.user_id
     ORDER BY j.created_at DESC LIMIT 100`,
  );
  res.json({
    jobs: rows.map((row) => ({
      id: row.id,
      projectId: row.project_id,
      title: row.title ?? '(proyek dihapus)',
      ownerEmail: row.owner_email,
      status: row.status,
      progress: row.progress,
      stage: row.stage,
      message: row.message,
      output: row.output,
      createdAt: row.created_at,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
    })),
  });
});

router.get('/audit', (req, res) => {
  const limit = Math.min(300, Math.max(10, Number(req.query.limit) || 100));
  const rows = q.all('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?', limit);
  res.json({
    logs: rows.map((row) => ({
      id: row.id,
      actorEmail: row.actor_email,
      action: row.action,
      target: row.target,
      meta: parseJson(row.meta, {}),
      createdAt: row.created_at,
    })),
  });
});

router.get('/system', async (_req, res) => {
  const settings = getSetting('render');
  const probe = async (command, args) => {
    try {
      const result = await runProcess(command, args, { timeoutMs: 10_000 });
      return result.stdout.split('\n')[0].trim() || result.stderr.split('\n')[0].trim() || 'ok';
    } catch (error) {
      return `tidak tersedia (${error.message})`;
    }
  };
  const [python, ffmpeg] = await Promise.all([
    probe(settings.pythonPath || 'python', ['--version']),
    probe(settings.ffmpegPath || 'ffmpeg', ['-version']),
  ]);
  res.json({
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    python,
    ffmpeg,
    remotion: '4.0.549',
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    dataDir: path.dirname(DB_PATH),
    dbBytes: fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0,
    projectsBytes: dirSize(PROJECTS_DIR),
  });
});

router.get('/posts', (_req, res) => {
  const rows = q.all(
    `SELECT p.*, pr.title AS project_title, u.email AS user_email
     FROM social_posts p
     LEFT JOIN projects pr ON pr.id = p.project_id
     LEFT JOIN users u ON u.id = p.user_id
     ORDER BY p.created_at DESC LIMIT 200`,
  );
  res.json({
    posts: rows.map((row) => ({
      id: row.id,
      projectId: row.project_id,
      projectTitle: row.project_title,
      userEmail: row.user_email,
      platform: row.platform,
      caption: row.caption,
      status: row.status,
      remoteUrl: row.remote_url,
      error: row.error,
      createdAt: row.created_at,
      publishedAt: row.published_at,
    })),
  });
});

router.get('/errors', (req, res) => {
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 50));
  const rows = q.all('SELECT * FROM server_errors ORDER BY created_at DESC LIMIT ?', limit);
  res.json({
    errors: rows.map((row) => ({
      id: row.id,
      method: row.method,
      path: row.path,
      status: row.status,
      message: row.message,
      stack: row.stack,
      actorEmail: row.actor_email,
      body: parseJson(row.body, null),
      createdAt: row.created_at,
    })),
  });
});

router.delete('/errors', (req, res) => {
  q.run('DELETE FROM server_errors');
  audit(req, 'admin.errors.clear');
  res.json({ ok: true });
});

export default router;
