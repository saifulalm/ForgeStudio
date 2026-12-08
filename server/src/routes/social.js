import express from 'express';
import { nowIso, q, uid } from '../db.js';
import { requireAdmin, requireAuth } from '../auth.js';
import { audit } from '../audit.js';
import {
  PLATFORMS,
  encryptToken,
  finishPost,
  mapPost,
  publicAccount,
  publishToPlatform,
  recordPost,
  videoFileFor,
} from '../social.js';

const router = express.Router();

function projectFor(req, id) {
  const row = q.get('SELECT * FROM projects WHERE id = ?', id);
  if (!row) return null;
  if (req.user.role === 'admin' || row.user_id === req.user.id) return row;
  return null;
}

router.get('/platforms', requireAuth, (_req, res) => {
  const accounts = q.all('SELECT * FROM social_accounts ORDER BY platform, label').map(publicAccount);
  const platforms = Object.entries(PLATFORMS).map(([key, meta]) => ({
    key,
    ...meta,
    accounts: accounts.filter((account) => account.platform === key),
  }));
  res.json({ platforms, accounts });
});

router.get('/accounts', requireAuth, (_req, res) => {
  res.json({ accounts: q.all('SELECT * FROM social_accounts ORDER BY platform, label').map(publicAccount) });
});

router.post('/accounts', requireAdmin, (req, res) => {
  const platform = String(req.body?.platform ?? '').trim();
  if (!PLATFORMS[platform]) return res.status(400).json({ error: 'Platform tidak dikenal.' });
  const label = String(req.body?.label ?? '').trim() || PLATFORMS[platform].label;
  const accountName = String(req.body?.accountName ?? '').trim();
  const accessToken = String(req.body?.accessToken ?? '').trim();
  if (!accountName) return res.status(400).json({ error: 'Nama akun wajib diisi.' });
  if (!accessToken) return res.status(400).json({ error: 'Access token wajib diisi.' });

  const id = uid();
  q.run(
    `INSERT INTO social_accounts (id, platform, label, account_name, access_token, refresh_token, token_expires_at, config, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
    id,
    platform,
    label,
    accountName,
    encryptToken(accessToken),
    req.body?.refreshToken ? encryptToken(String(req.body.refreshToken)) : null,
    req.body?.tokenExpiresAt || null,
    JSON.stringify(req.body?.config ?? {}),
    req.user.id,
    nowIso(),
    nowIso(),
  );
  audit(req, 'social.account.create', `${platform}:${accountName}`);
  res.status(201).json({ account: publicAccount(q.get('SELECT * FROM social_accounts WHERE id = ?', id)) });
});

router.put('/accounts/:id', requireAdmin, (req, res) => {
  const row = q.get('SELECT * FROM social_accounts WHERE id = ?', req.params.id);
  if (!row) return res.status(404).json({ error: 'Akun sosial tidak ditemukan.' });
  const config = req.body?.config === undefined ? row.config : JSON.stringify(req.body.config ?? {});
  q.run(
    `UPDATE social_accounts SET label = ?, account_name = ?, access_token = ?, refresh_token = ?, token_expires_at = ?,
       config = ?, status = ?, updated_at = ? WHERE id = ?`,
    String(req.body?.label ?? row.label).trim() || row.label,
    String(req.body?.accountName ?? row.account_name).trim() || row.account_name,
    req.body?.accessToken ? encryptToken(String(req.body.accessToken)) : row.access_token,
    req.body?.refreshToken ? encryptToken(String(req.body.refreshToken)) : row.refresh_token,
    req.body?.tokenExpiresAt ?? row.token_expires_at,
    config,
    req.body?.status === 'inactive' ? 'inactive' : 'active',
    nowIso(),
    row.id,
  );
  audit(req, 'social.account.update', `${row.platform}:${row.account_name}`);
  res.json({ account: publicAccount(q.get('SELECT * FROM social_accounts WHERE id = ?', row.id)) });
});

router.delete('/accounts/:id', requireAdmin, (req, res) => {
  const row = q.get('SELECT * FROM social_accounts WHERE id = ?', req.params.id);
  if (!row) return res.status(404).json({ error: 'Akun sosial tidak ditemukan.' });
  q.run('DELETE FROM social_accounts WHERE id = ?', row.id);
  audit(req, 'social.account.delete', `${row.platform}:${row.account_name}`);
  res.json({ ok: true });
});

router.get('/posts', requireAuth, (req, res) => {
  const where = [];
  const params = [];
  if (req.query.projectId) {
    where.push('project_id = ?');
    params.push(req.query.projectId);
  }
  if (req.user.role !== 'admin') {
    where.push('user_id = ?');
    params.push(req.user.id);
  }
  const sql = `SELECT p.*, pr.title AS project_title
    FROM social_posts p
    LEFT JOIN projects pr ON pr.id = p.project_id
    ${where.length ? 'WHERE ' + where.map((clause) => clause.replace(/^user_id/, 'p.user_id').replace(/^project_id/, 'p.project_id')).join(' AND ') : ''}
    ORDER BY p.created_at DESC LIMIT 100`;
  res.json({ posts: q.all(sql, ...params).map(mapPost) });
});

router.post('/publish', requireAuth, async (req, res) => {
  const project = projectFor(req, String(req.body?.projectId ?? ''));
  if (!project) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const platforms = Array.isArray(req.body?.platforms) ? [...new Set(req.body.platforms.map(String))] : [];
  if (!platforms.length) return res.status(400).json({ error: 'Pilih minimal satu platform.' });
  const caption = String(req.body?.caption ?? project.title ?? '');
  const file = videoFileFor(project);
  if (!file) return res.status(400).json({ error: 'Render video dulu sebelum publikasi.' });

  const results = [];
  for (const platform of platforms) {
    if (!PLATFORMS[platform]) {
      results.push({ platform, status: 'failed', error: 'Platform tidak dikenal.' });
      continue;
    }
    const accountRow = req.body?.accountId
      ? q.get('SELECT * FROM social_accounts WHERE id = ? AND platform = ?', String(req.body.accountId), platform)
      : q.get('SELECT * FROM social_accounts WHERE platform = ? AND status = ? ORDER BY created_at LIMIT 1', platform, 'active');
    if (!accountRow) {
      const post = recordPost({ projectId: project.id, userId: req.user.id, platform, accountId: null, caption });
      results.push(finishPost(post.id, { status: 'failed', error: `Belum ada akun ${PLATFORMS[platform].label} yang terhubung.` }));
      continue;
    }
    const post = recordPost({ projectId: project.id, userId: req.user.id, platform, accountId: accountRow.id, caption });
    try {
      const published = await publishToPlatform({
        account: accountRow,
        file,
        caption,
        publicVideoPath: project.output_url,
      });
      const done = finishPost(post.id, { status: 'published', ...published });
      results.push(done);
      audit(req, 'social.publish', `${platform}:${project.id}`, { remoteId: published.remoteId });
    } catch (error) {
      results.push(finishPost(post.id, { status: 'failed', error: String(error.message).slice(0, 900) }));
    }
  }

  res.json({
    posts: results.map(mapPost),
    summary: {
      published: results.filter((row) => row.status === 'published').length,
      failed: results.filter((row) => row.status === 'failed').length,
    },
  });
});

export default router;
