import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import {
  BGM_DIR,
  SETTINGS_DEFAULTS,
  getBrandPresets,
  getSetting,
  getUserAiSettings,
  nowIso,
  q,
  saveSetting,
  saveUserAiSettings,
  uid,
} from '../db.js';
import { requireAdmin, requireAuth } from '../auth.js';
import { audit } from '../audit.js';
import {
  AI_PROVIDERS,
  MODEL_CATALOG,
  REASONING_EFFORTS,
  aiConfig,
  clampThinkingBudget,
  testAiConnection,
  listAiModels,
  previewStoryboard,
} from '../services/ai.js';
import { probeVoice } from '../services/tts.js';

const router = express.Router();
const ALLOWED_KEYS = new Set(Object.keys(SETTINGS_DEFAULTS));

export const BRAND_FONTS = [
  'Montserrat',
  'Poppins',
  'Inter',
  'Nunito',
  'Lora',
  'Playfair Display',
  'Bebas Neue',
  'Merriweather',
];
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const DEFAULT_PALETTE = { background: '#0b0f19', accent: '#e4572e', text: '#f7f3ee', secondary: '#22303f' };

function colorOr(value, fallback) {
  const color = String(value ?? '').trim();
  return HEX_COLOR.test(color) ? color : fallback;
}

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
  const anthropic = ai.anthropic ?? {};
  return {
    general: getSetting('general'),
    ai: {
      ...ai,
      apiKey: maskKey(ai.apiKey),
      hasKey: Boolean(ai.apiKey),
      anthropic: { ...anthropic, apiKey: maskKey(anthropic.apiKey), hasKey: Boolean(anthropic.apiKey) },
    },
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

function personalAiPayload(userId) {
  const global = getSetting('ai');
  const config = aiConfig(userId);
  const personal = getUserAiSettings(userId);
  return {
    provider: config.provider,
    baseUrl: config.baseUrl,
    model: config.model,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
    thinkingEnabled: config.thinking.enabled,
    thinkingBudget: config.thinking.budgetTokens,
    reasoningEffort: config.reasoningEffort,
    hasKey: Boolean(config.apiKey),
    apiKey: maskKey(config.apiKey),
    source: personal?.apiKey ? 'personal' : 'global',
    personal: personal
      ? {
        provider: personal.provider,
        baseUrl: personal.baseUrl,
        model: personal.model,
        temperature: personal.temperature,
        maxTokens: personal.maxTokens,
        thinkingEnabled: personal.thinkingEnabled,
        thinkingBudget: personal.thinkingBudget,
        reasoningEffort: personal.reasoningEffort,
        hasKey: Boolean(personal.apiKey),
      }
      : null,
    defaults: {
      openai: { baseUrl: global.baseUrl, model: global.model },
      anthropic: {
        baseUrl: global.anthropic?.baseUrl || 'https://ai.bluepack.my.id/anthropic',
        model: global.anthropic?.model || 'claude-sonnet-4-5',
      },
    },
    global: {
      provider: global.provider ?? 'openai',
      baseUrl: global.baseUrl,
      hasKey: Boolean(global.apiKey),
      anthropic: {
        baseUrl: global.anthropic?.baseUrl ?? '',
        model: global.anthropic?.model ?? '',
        hasKey: Boolean(global.anthropic?.apiKey),
      },
    },
  };
}

router.get('/ai', (req, res) => {
  res.json(personalAiPayload(req.user.id));
});

router.put('/me/ai', (req, res) => {
  const body = req.body ?? {};
  const patch = {};

  if (body.provider !== undefined) {
    const provider = String(body.provider ?? '').trim();
    if (!AI_PROVIDERS.includes(provider)) {
      return res.status(400).json({ error: 'Provider harus openai atau anthropic.' });
    }
    const current = getUserAiSettings(req.user.id);
    if (current && current.provider !== provider) {
      if (body.baseUrl === undefined) patch.baseUrl = '';
      if (body.model === undefined) patch.model = '';
      if (!body.apiKey) patch.apiKey = '';
    }
    patch.provider = provider;
  }

  if (body.baseUrl !== undefined) {
    const baseUrl = String(body.baseUrl ?? '').trim();
    if (baseUrl) {
      let parsed;
      try {
        parsed = new URL(baseUrl);
      } catch {
        return res.status(400).json({ error: 'Base URL tidak valid.' });
      }
      if (!/^https?:$/.test(parsed.protocol)) {
        return res.status(400).json({ error: 'Base URL harus diawali http:// atau https://.' });
      }
    }
    patch.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  if (body.model !== undefined) patch.model = String(body.model ?? '').trim().slice(0, 120);

  if (body.temperature !== undefined) {
    if (body.temperature === null) {
      patch.temperature = null;
    } else {
      const temperature = Number(body.temperature);
      if (Number.isNaN(temperature)) return res.status(400).json({ error: 'Temperature harus berupa angka.' });
      patch.temperature = Math.min(2, Math.max(0, temperature));
    }
  }

  if (body.maxTokens !== undefined) {
    if (body.maxTokens === null) {
      patch.maxTokens = null;
    } else {
      const maxTokens = Number(body.maxTokens);
      if (!Number.isInteger(maxTokens) || maxTokens < 128 || maxTokens > 32000) {
        return res.status(400).json({ error: 'Maks token harus bilangan bulat 128–32000.' });
      }
      patch.maxTokens = maxTokens;
    }
  }

  if (body.apiKey !== undefined) {
    const apiKey = String(body.apiKey ?? '').trim();
    if (apiKey) patch.apiKey = apiKey;
  }

  if (body.thinkingEnabled !== undefined) patch.thinkingEnabled = Boolean(body.thinkingEnabled);

  if (body.thinkingBudget !== undefined) {
    if (body.thinkingBudget === null) {
      patch.thinkingBudget = null;
    } else {
      const budget = Number(body.thinkingBudget);
      if (!Number.isInteger(budget) || budget < 1024 || budget > 16000) {
        return res.status(400).json({ error: 'Budget thinking harus bilangan bulat 1024–16000.' });
      }
      patch.thinkingBudget = budget;
    }
  }

  if (body.reasoningEffort !== undefined) {
    const effort = String(body.reasoningEffort ?? '').trim().toLowerCase();
    if (effort && !REASONING_EFFORTS.includes(effort)) {
      return res.status(400).json({ error: 'Reasoning effort harus low, medium, atau high.' });
    }
    patch.reasoningEffort = effort;
  }

  if (body.clearApiKey === true) patch.apiKey = '';

  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ error: 'Tidak ada perubahan untuk disimpan.' });
  }

  saveUserAiSettings(req.user.id, patch);
  audit(req, 'settings.ai.personal', 'ai', Object.keys(patch));
  res.json(personalAiPayload(req.user.id));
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
    if (payload.provider !== undefined && !AI_PROVIDERS.includes(payload.provider)) {
      return res.status(400).json({ error: 'Provider harus openai atau anthropic.' });
    }
    if (payload.anthropic !== undefined) {
      const current = getSetting('ai').anthropic ?? {};
      const anthropic = { ...current, ...(payload.anthropic ?? {}) };
      if (!anthropic.apiKey || anthropic.apiKey.includes('••')) anthropic.apiKey = current.apiKey ?? '';
      delete anthropic.hasKey;
      if (anthropic.baseUrl) {
        const raw = String(anthropic.baseUrl).replace(/\/+$/, '');
        if (!/^https?:\/\//.test(raw)) {
          return res.status(400).json({ error: 'Base URL Anthropic harus diawali http:// atau https://.' });
        }
        anthropic.baseUrl = raw;
      }
      payload.anthropic = anthropic;
    }
    if (payload.temperature !== undefined) {
      payload.temperature = Math.min(1.5, Math.max(0, Number(payload.temperature) || 0));
    }
    if (payload.thinking !== undefined) {
      const thinking = payload.thinking ?? {};
      payload.thinking = {
        enabled: Boolean(thinking.enabled),
        budgetTokens: clampThinkingBudget(thinking.budgetTokens),
      };
    }
    if (payload.reasoningEffort !== undefined) {
      const effort = String(payload.reasoningEffort ?? '').trim().toLowerCase();
      if (effort && !REASONING_EFFORTS.includes(effort)) {
        return res.status(400).json({ error: 'Reasoning effort harus low, medium, atau high.' });
      }
      payload.reasoningEffort = effort;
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

router.post('/ai/test', async (req, res) => {
  try {
    const result = await testAiConnection(req.user.id);
    audit(req, 'settings.ai.test', 'ai', { ok: true });
    res.json(result);
  } catch (error) {
    audit(req, 'settings.ai.test', 'ai', { ok: false });
    res.status(502).json({ error: String(error.message ?? error) });
  }
});

router.get('/ai/models', async (req, res) => {
  try {
    res.json(await listAiModels(req.user.id));
  } catch (error) {
    res.status(502).json({ error: String(error.message ?? error) });
  }
});

router.post('/ai/playground', async (req, res) => {
  const topic = String(req.body?.topic ?? '').trim();
  if (topic.length < 3) return res.status(400).json({ error: 'Topik minimal 3 karakter.' });
  try {
    const result = await previewStoryboard({ topic, duration: Number(req.body?.duration) || 30, userId: req.user.id });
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
  res.json({ brands: getBrandPresets(), fonts: BRAND_FONTS });
});

function normalizeBrandPayload(body) {
  const name = String(body?.name ?? '').trim();
  if (!name) throw new Error('Nama brand wajib diisi.');
  const subtitleTemplate = String(body?.subtitleTemplate ?? '').trim().slice(0, 80);
  const rawPalette = body?.palette ?? {};
  const palette = {
    background: colorOr(rawPalette.background, DEFAULT_PALETTE.background),
    accent: colorOr(rawPalette.accent, DEFAULT_PALETTE.accent),
    text: colorOr(rawPalette.text, DEFAULT_PALETTE.text),
    secondary: colorOr(rawPalette.secondary, DEFAULT_PALETTE.secondary),
  };
  const categories = Array.isArray(body?.highlights?.categories) ? body.highlights.categories : [];
  const highlights = {
    categories: categories
      .map((category) => ({
        name: String(category.name ?? 'kategori').slice(0, 40),
        color: colorOr(category.color, palette.accent),
        words: Array.isArray(category.words) ? category.words.map(String).filter(Boolean).slice(0, 40) : [],
        caseSensitive: Boolean(category.caseSensitive),
      }))
      .filter((category) => category.words.length > 0),
  };
  const requestedFont = String(body?.font ?? '').trim();
  const font = BRAND_FONTS.includes(requestedFont) ? requestedFont : BRAND_FONTS[0];
  return { name: name.slice(0, 60), subtitleTemplate, palette, font, highlights };
}

function setDefaultBrand(id) {
  q.run('UPDATE brand_presets SET is_default = 0 WHERE id <> ?', id);
  q.run('UPDATE brand_presets SET is_default = 1 WHERE id = ?', id);
}

function ensureDefaultBrand() {
  const hasDefault = q.get('SELECT COUNT(*) AS total FROM brand_presets WHERE is_default = 1');
  if (Number(hasDefault.total) > 0) return;
  const first = q.get('SELECT id FROM brand_presets ORDER BY created_at LIMIT 1');
  if (first) setDefaultBrand(first.id);
}

router.post('/brands', requireAdmin, (req, res) => {
  try {
    const payload = normalizeBrandPayload(req.body);
    const id = uid();
    const stamp = nowIso();
    const wantsDefault = req.body?.isDefault === true;
    q.run(
      `INSERT INTO brand_presets (id, name, subtitle_template, palette, font, highlights, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      id,
      payload.name,
      payload.subtitleTemplate,
      JSON.stringify(payload.palette),
      payload.font,
      JSON.stringify(payload.highlights),
      stamp,
      stamp,
    );
    const count = q.get('SELECT COUNT(*) AS total FROM brand_presets');
    if (wantsDefault || Number(count.total) === 1) setDefaultBrand(id);
    audit(req, 'brand.create', id, { name: payload.name });
    res.status(201).json({ brands: getBrandPresets(), fonts: BRAND_FONTS });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.post('/brands/:id/default', requireAdmin, (req, res) => {
  const existing = q.get('SELECT id FROM brand_presets WHERE id = ?', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Brand preset tidak ditemukan.' });
  setDefaultBrand(req.params.id);
  audit(req, 'brand.default', req.params.id);
  res.json({ brands: getBrandPresets(), fonts: BRAND_FONTS });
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
    if (req.body?.isDefault === true) setDefaultBrand(req.params.id);
    audit(req, 'brand.update', req.params.id, { name: payload.name });
    res.json({ brands: getBrandPresets(), fonts: BRAND_FONTS });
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
  ensureDefaultBrand();
  audit(req, 'brand.delete', req.params.id);
  res.json({ brands: getBrandPresets(), fonts: BRAND_FONTS });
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
