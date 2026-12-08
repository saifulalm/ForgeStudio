import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import {
  BGM_DIR,
  SETTINGS_DEFAULTS,
  getBrandPresets,
  getSetting,
  nowIso,
  q,
  saveSetting,
  uid,
} from '../db.js';
import { requireAdmin, requireAuth } from '../auth.js';
import { audit } from '../audit.js';
import { testAiConnection, listAiModels, previewStoryboard } from '../services/ai.js';
import { probeVoice } from '../services/tts.js';

const router = express.Router();
const ALLOWED_KEYS = new Set(Object.keys(SETTINGS_DEFAULTS));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

function maskKey(key) {
  if (!key) return '';
  return `${String(key).slice(0, 3)}••••••${String(key).slice(-4)}`;
}

function settingsPayload() {
  const ai = getSetting('ai');
  return {
    general: getSetting('general'),
    ai: { ...ai, apiKey: maskKey(ai.apiKey), hasKey: Boolean(ai.apiKey) },
    tts: getSetting('tts'),
    render: getSetting('render'),
  };
}

router.use(requireAuth);

router.get('/public', (_req, res) => {
  const tts = getSetting('tts');
  const render = getSetting('render');
  res.json({
    general: getSetting('general'),
    brands: getBrandPresets(),
    tts: { voice: tts.voice },
    render: { width: render.width, height: render.height, fps: render.fps },
  });
});

router.get('/', requireAdmin, (_req, res) => {
  res.json(settingsPayload());
});

router.put('/:key', requireAdmin, (req, res) => {
  const key = req.params.key;
  if (!ALLOWED_KEYS.has(key)) return res.status(400).json({ error: 'Pengaturan tidak dikenal.' });
  const payload = { ...(req.body ?? {}) };

  if (key === 'ai') {
    if (!payload.apiKey || payload.apiKey === maskKey(getSetting('ai').apiKey) || payload.apiKey.includes('••')) {
      delete payload.apiKey;
    }
    delete payload.hasKey;
    if (payload.temperature !== undefined) {
      payload.temperature = Math.min(1.5, Math.max(0, Number(payload.temperature) || 0));
    }
  }
  if (key === 'render') {
    for (const field of ['width', 'height', 'fps', 'crf', 'concurrency']) {
      if (payload[field] !== undefined) payload[field] = Number(payload[field]);
    }
    if (payload.fps !== undefined && (payload.fps < 10 || payload.fps > 60)) {
      return res.status(400).json({ error: 'FPS harus antara 10 dan 60.' });
    }
  }
  if (key === 'tts' && payload.bgmVolume !== undefined) {
    payload.bgmVolume = Math.min(1, Math.max(0, Number(payload.bgmVolume) || 0));
  }

  saveSetting(key, payload);
  audit(req, 'settings.update', key, Object.keys(payload));
  res.json(settingsPayload());
});

router.post('/ai/test', requireAdmin, async (req, res) => {
  try {
    const result = await testAiConnection();
    audit(req, 'settings.ai.test', 'ai', { ok: true });
    res.json(result);
  } catch (error) {
    audit(req, 'settings.ai.test', 'ai', { ok: false });
    res.status(502).json({ error: String(error.message ?? error) });
  }
});

router.get('/ai/models', requireAdmin, async (_req, res) => {
  try {
    res.json(await listAiModels());
  } catch (error) {
    res.status(502).json({ error: String(error.message ?? error) });
  }
});

router.post('/ai/playground', requireAdmin, async (req, res) => {
  const topic = String(req.body?.topic ?? '').trim();
  if (topic.length < 3) return res.status(400).json({ error: 'Topik minimal 3 karakter.' });
  try {
    const result = await previewStoryboard({ topic, duration: Number(req.body?.duration) || 30 });
    audit(req, 'settings.ai.playground', topic.slice(0, 80), { scenes: result.storyboard?.scenes?.length ?? 0 });
    res.json(result);
  } catch (error) {
    res.status(502).json({ error: String(error.message ?? error) });
  }
});

router.post('/tts/preview', requireAdmin, async (_req, res) => {
  try {
    const result = await probeVoice();
    res.json(result);
  } catch (error) {
    res.status(502).json({ error: String(error.message ?? error) });
  }
});

router.get('/brands', (_req, res) => {
  res.json({ brands: getBrandPresets() });
});

function normalizeBrandPayload(body) {
  const name = String(body?.name ?? '').trim();
  if (!name) throw new Error('Nama brand wajib diisi.');
  const subtitleTemplate = String(body?.subtitleTemplate ?? '').trim();
  const palette = {
    background: String(body?.palette?.background ?? '#0b0f19'),
    accent: String(body?.palette?.accent ?? '#e4572e'),
    text: String(body?.palette?.text ?? '#f7f3ee'),
    secondary: String(body?.palette?.secondary ?? '#22303f'),
  };
  const categories = Array.isArray(body?.highlights?.categories) ? body.highlights.categories : [];
  const highlights = {
    categories: categories
      .map((category) => ({
        name: String(category.name ?? 'kategori').slice(0, 40),
        color: String(category.color ?? palette.accent),
        words: Array.isArray(category.words) ? category.words.map(String).filter(Boolean).slice(0, 40) : [],
      }))
      .filter((category) => category.words.length > 0),
  };
  return { name, subtitleTemplate, palette, font: String(body?.font ?? 'Montserrat'), highlights };
}

router.post('/brands', requireAdmin, (req, res) => {
  try {
    const payload = normalizeBrandPayload(req.body);
    const id = uid();
    const stamp = nowIso();
    q.run(
      `INSERT INTO brand_presets (id, name, subtitle_template, palette, font, highlights, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      payload.name,
      payload.subtitleTemplate,
      JSON.stringify(payload.palette),
      payload.font,
      JSON.stringify(payload.highlights),
      stamp,
      stamp,
    );
    audit(req, 'brand.create', id, { name: payload.name });
    res.status(201).json({ brands: getBrandPresets() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/brands/:id', requireAdmin, (req, res) => {
  const existing = q.get('SELECT id FROM brand_presets WHERE id = ?', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Brand preset tidak ditemukan.' });
  try {
    const payload = normalizeBrandPayload(req.body);
    q.run(
      `UPDATE brand_presets SET name = ?, subtitle_template = ?, palette = ?, font = ?, highlights = ?, updated_at = ?
       WHERE id = ?`,
      payload.name,
      payload.subtitleTemplate,
      JSON.stringify(payload.palette),
      payload.font,
      JSON.stringify(payload.highlights),
      nowIso(),
      req.params.id,
    );
    audit(req, 'brand.update', req.params.id, { name: payload.name });
    res.json({ brands: getBrandPresets() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.delete('/brands/:id', requireAdmin, (req, res) => {
  const used = q.get('SELECT COUNT(*) AS total FROM projects WHERE brand_preset_id = ?', req.params.id);
  if (Number(used.total) > 0) {
    return res.status(409).json({ error: `Brand masih dipakai ${used.total} proyek. Pindahkan proyeknya dulu.` });
  }
  q.run('DELETE FROM brand_presets WHERE id = ?', req.params.id);
  audit(req, 'brand.delete', req.params.id);
  res.json({ brands: getBrandPresets() });
});

router.get('/bgm', (_req, res) => {
  const files = fs.readdirSync(BGM_DIR)
    .filter((file) => /\.(mp3|wav|m4a|ogg)$/i.test(file))
    .map((file) => {
      const stat = fs.statSync(path.join(BGM_DIR, file));
      return { name: file, size: stat.size, url: `/media/bgm/${encodeURIComponent(file)}` };
    });
  res.json({ files });
});

router.post('/bgm', requireAdmin, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File audio tidak ditemukan.' });
  if (!/\.(mp3|wav|m4a|ogg)$/i.test(req.file.originalname)) {
    return res.status(400).json({ error: 'Format harus mp3, wav, m4a, atau ogg.' });
  }
  const safeName = path.basename(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
  const destination = path.join(BGM_DIR, safeName);
  fs.writeFileSync(destination, req.file.buffer);
  audit(req, 'bgm.upload', safeName, { size: req.file.size });
  res.status(201).json({ ok: true, name: safeName, url: `/media/bgm/${encodeURIComponent(safeName)}` });
});

router.delete('/bgm/:name', requireAdmin, (req, res) => {
  const safeName = path.basename(req.params.name);
  const target = path.join(BGM_DIR, safeName);
  if (!fs.existsSync(target)) return res.status(404).json({ error: 'File tidak ditemukan.' });
  fs.rmSync(target);
  audit(req, 'bgm.delete', safeName);
  res.json({ ok: true });
});

export default router;
