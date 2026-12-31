import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECTS_DIR, getBrandPreset, getBrandPresets, getSetting, mapProject, nowIso, parseJson, q, uid } from '../db.js';
import { requireAuth } from '../auth.js';
import { audit } from '../audit.js';
import { generateStoryboard } from '../services/ai.js';
import {
  ATMOSPHERES,
  DURATION_MAX,
  DURATION_MIN,
  normalizeAtmosphere,
  normalizeFilter,
  normalizeStoryboard,
} from '../services/storyboard.js';
import { VISUAL_LOOKS, lookById, normalizeLook } from '../services/looks.js';
import { generateAudio } from '../services/tts.js';
import { startRender, totalDuration } from '../services/render.js';

const router = express.Router();
router.use(requireAuth);

function projectForUser(req, id) {
  const row = q.get(
    `SELECT p.*, u.email AS owner_email, u.name AS owner_name
     FROM projects p JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
    id,
  );
  if (!row) return null;
  if (row.user_id !== req.user.id && req.user.role !== 'admin') return null;
  return row;
}

function resolvePreset(brandPresetId, user) {
  const presets = getBrandPresets();
  if (brandPresetId && getBrandPreset(brandPresetId)) return getBrandPreset(brandPresetId);
  const userPreset = getBrandPreset(user?.brandPresetId);
  if (userPreset) return userPreset;
  return presets.find((preset) => preset.isDefault) || presets[0] || null;
}

function clampDuration(value, fallback) {
  const parsed = Math.round(Number(value));
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(DURATION_MAX, Math.max(DURATION_MIN, parsed));
}

router.get('/', (req, res) => {
  const all = req.query.all === '1' && req.user.role === 'admin';
  const rows = all
    ? q.all(`SELECT p.*, u.email AS owner_email, u.name AS owner_name FROM projects p
             JOIN users u ON u.id = p.user_id ORDER BY p.created_at DESC`)
    : q.all(
      `SELECT p.*, u.email AS owner_email, u.name AS owner_name FROM projects p
       JOIN users u ON u.id = p.user_id WHERE p.user_id = ? ORDER BY p.created_at DESC`,
      req.user.id,
    );
  res.json({ projects: rows.map((row) => mapProject(row, { includeOwner: true })) });
});

router.post('/', (req, res) => {
  const mode = req.body?.mode === 'script' ? 'script' : 'topic';
  const title = String(req.body?.title ?? '').trim();
  const topic = String(req.body?.topic ?? '').trim();
  const script = String(req.body?.script ?? '').trim();
  const duration = clampDuration(req.body?.duration, 60);
  const look = normalizeLook(req.body?.look);
  const filter = normalizeFilter(req.body?.filter ?? lookById(look).filter);
  const atmosphere = normalizeAtmosphere(req.body?.atmosphere);
  const preset = resolvePreset(req.body?.brandPresetId, req.user);

  if (mode === 'topic' && !topic) return res.status(400).json({ error: 'Topik wajib diisi untuk mode AI.' });
  if (mode === 'script' && !script) return res.status(400).json({ error: 'Naskah wajib diisi untuk mode naskah.' });
  if (!preset) return res.status(400).json({ error: 'Belum ada brand preset. Buat dulu di Settings › Brand.' });

  const id = uid();
  const timestamp = nowIso();
  const bgm = getSetting('tts').bgmFile;
  const bgmUrl = bgm ? `/media/bgm/${encodeURIComponent(bgm)}` : null;
  q.run(
    `INSERT INTO projects (id, user_id, title, mode, topic, source_script, duration, filter, look, atmosphere, brand_preset_id, status, bgm_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
    id,
    req.user.id,
    (title || topic || 'Proyek tanpa judul').slice(0, 120),
    mode,
    topic || null,
    script || null,
    duration,
    filter,
    look,
    atmosphere,
    preset.id,
    bgmUrl,
    timestamp,
    timestamp,
  );
  fs.mkdirSync(path.join(PROJECTS_DIR, id), { recursive: true });
  audit(req, 'project.create', id, { mode, duration });
  const row = q.get(
    `SELECT p.*, u.email AS owner_email, u.name AS owner_name FROM projects p
     JOIN users u ON u.id = p.user_id WHERE p.id = ?`,
    id,
  );
  res.status(201).json({ project: mapProject(row, { includeOwner: true }) });
});

router.get('/:id/storyboard', (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const storyboard = parseJson(row.storyboard, { scenes: [] });
  const preset = getBrandPreset(row.brand_preset_id);
  const scenes = (storyboard.scenes ?? []).map((scene, index) => ({
    index: index + 1,
    id: scene.id ?? index + 1,
    narration: scene.narration ?? '',
    caption: scene.caption ?? '',
    duration: Number(scene.duration) || 0,
    frames: Math.round((Number(scene.duration) || 0) * (getSetting('render').fps || 30)),
    camera: scene.camera ?? '',
    mood: scene.mood ?? '',
    background: scene.background ?? '',
    environment: scene.environment ?? '',
    actors: scene.actors ?? [],
    highlightKeywords: scene.highlightKeywords ?? [],
  }));
  const totalSeconds = scenes.reduce((sum, scene) => sum + scene.duration, 0);
  res.json({
    projectId: row.id,
    title: storyboard.title ?? row.title,
    summary: storyboard.summary ?? '',
    sceneCount: scenes.length,
    totalSeconds: Number(totalSeconds.toFixed(2)),
    scenes,
    filter: normalizeFilter(row.filter),
    look: normalizeLook(row.look),
    looks: VISUAL_LOOKS,
    atmospheres: ATMOSPHERES,
    preset: preset
      ? { id: preset.id, name: preset.name, palette: preset.palette, font: preset.font }
      : null,
  });
});

router.get('/:id', (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const jobs = q.all('SELECT * FROM render_jobs WHERE project_id = ? ORDER BY created_at DESC LIMIT 10', row.id);
  let vttText = null;
  if (row.vtt_url) {
    const vttPath = path.join(PROJECTS_DIR, row.id, 'narasi.vtt');
    if (fs.existsSync(vttPath)) vttText = fs.readFileSync(vttPath, 'utf8');
  }
  res.json({
    project: mapProject(row, { includeOwner: true }),
    vttText,
    preset: getBrandPreset(row.brand_preset_id),
    presets: getBrandPresets(),
    looks: VISUAL_LOOKS,
    atmospheres: ATMOSPHERES,
    jobs: jobs.map((job) => ({
      id: job.id,
      status: job.status,
      progress: job.progress,
      stage: job.stage,
      message: job.message,
      output: job.output,
      createdAt: job.created_at,
      finishedAt: job.finished_at,
    })),
    renderSettings: getSetting('render'),
  });
});

router.put('/:id', (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });

  const title = String(req.body?.title ?? row.title).trim().slice(0, 120) || row.title;
  const duration = clampDuration(req.body?.duration, row.duration);
  const look = normalizeLook(req.body?.look ?? row.look);
  const filter = normalizeFilter(req.body?.filter ?? lookById(look).filter ?? row.filter);
  const atmosphere = normalizeAtmosphere(req.body?.atmosphere ?? row.atmosphere);
  const presetId = req.body?.brandPresetId ?? row.brand_preset_id;
  const preset = resolvePreset(presetId, req.user);
  if (!preset) return res.status(400).json({ error: 'Brand preset tidak ditemukan.' });

  let storyboard = parseJson(row.storyboard, null);
  if (req.body?.storyboard) {
    try {
      storyboard = normalizeStoryboard(req.body.storyboard, { preset, targetDuration: duration });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  q.run(
    `UPDATE projects SET title = ?, duration = ?, filter = ?, look = ?, atmosphere = ?, brand_preset_id = ?, storyboard = ?, updated_at = ?
     WHERE id = ?`,
    title,
    duration,
    filter,
    look,
    atmosphere,
    preset.id,
    storyboard ? JSON.stringify(storyboard) : null,
    nowIso(),
    row.id,
  );
  audit(req, 'project.update', row.id);
  const updated = projectForUser(req, row.id);
  res.json({ project: mapProject(updated, { includeOwner: true }) });
});

router.delete('/:id', (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  q.run('DELETE FROM render_jobs WHERE project_id = ?', row.id);
  q.run('DELETE FROM projects WHERE id = ?', row.id);
  fs.rmSync(path.join(PROJECTS_DIR, row.id), { recursive: true, force: true });
  audit(req, 'project.delete', row.id, { title: row.title });
  res.json({ ok: true });
});

router.post('/:id/generate', async (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const preset = resolvePreset(row.brand_preset_id, req.user);
  if (!preset) return res.status(400).json({ error: 'Brand preset tidak ditemukan.' });

  try {
    const { storyboard, source } = await generateStoryboard({
      mode: row.mode,
      topic: row.topic,
      script: row.source_script,
      duration: row.duration,
      preset,
      userId: req.user.id,
    });
    storyboard.title = storyboard.title || row.title;
    const scenesJson = JSON.stringify(storyboard.scenes);
    q.run(
      `UPDATE projects SET storyboard = ?, scenes = ?, status = ?, error = NULL,
       audio_url = NULL, vtt_url = NULL, output_url = NULL, updated_at = ? WHERE id = ?`,
      JSON.stringify(storyboard),
      scenesJson,
      'storyboard_ready',
      nowIso(),
      row.id,
    );
    audit(req, 'project.generate', row.id, { source });
    res.json({ project: mapProject(projectForUser(req, row.id), { includeOwner: true }), source });
  } catch (error) {
    const message = String(error.message ?? error);
    q.run('UPDATE projects SET status = ?, error = ?, updated_at = ? WHERE id = ?', 'error', message, nowIso(), row.id);
    res.status(502).json({ error: message });
  }
});

router.post('/:id/audio', async (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const storyboard = parseJson(row.storyboard, null);
  if (!storyboard?.scenes?.length) return res.status(400).json({ error: 'Buat storyboard dulu sebelum audio.' });

  try {
    const result = await generateAudio(row, storyboard);
    const scenes = result.scenes;
    const updatedStoryboard = { ...storyboard, scenes };
    const bgm = getSetting('tts').bgmFile;
    const bgmUrl = bgm ? `/media/bgm/${encodeURIComponent(bgm)}` : null;
    q.run(
      `UPDATE projects SET scenes = ?, storyboard = ?, audio_url = ?, vtt_url = ?, bgm_url = ?, status = 'audio_ready', error = NULL, updated_at = ?
       WHERE id = ?`,
      JSON.stringify(scenes),
      JSON.stringify(updatedStoryboard),
      result.audioUrl,
      result.vttUrl,
      bgmUrl,
      nowIso(),
      row.id,
    );
    audit(req, 'project.audio', row.id);
    res.json({
      project: mapProject(projectForUser(req, row.id), { includeOwner: true }),
      duration: result.duration,
      preview: result.audioUrl,
    });
  } catch (error) {
    const message = String(error.message ?? error);
    q.run('UPDATE projects SET status = ?, error = ?, updated_at = ? WHERE id = ?', 'error', message, nowIso(), row.id);
    res.status(502).json({ error: message });
  }
});

router.post('/:id/render', async (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const storyboard = parseJson(row.storyboard, null);
  if (!storyboard?.scenes?.length) return res.status(400).json({ error: 'Storyboard belum siap.' });
  if (!row.audio_url) return res.status(400).json({ error: 'Buat narasi audio dulu sebelum render.' });

  const project = mapProject(row);
  project.storyboard = storyboard;
  const job = await startRender({ project, preset: resolvePreset(row.brand_preset_id, req.user), io: req.app.locals.io });
  audit(req, 'project.render', row.id, { jobId: job.id, duration: totalDuration(project.scenes ?? storyboard.scenes) });
  res.status(202).json({ job });
});

router.get('/:id/jobs', (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const jobs = q.all('SELECT * FROM render_jobs WHERE project_id = ? ORDER BY created_at DESC LIMIT 10', row.id);
  res.json({ jobs });
});

router.get('/:id/download', (req, res) => {
  const row = projectForUser(req, req.params.id);
  if (!row) return res.status(404).json({ error: 'Proyek tidak ditemukan.' });
  const file = path.join(PROJECTS_DIR, row.id, 'output.mp4');
  if (!row.output_url || !fs.existsSync(file)) return res.status(404).json({ error: 'Video belum dirender.' });
  res.download(file, `${row.title.replace(/[^a-z0-9-_ ]/gi, '').trim() || 'storyforge'}.mp4`);
});

export default router;
