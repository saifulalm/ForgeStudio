import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { PROJECTS_DIR, ROOT_DIR, getSetting, q, nowIso, uid } from '../db.js';
import { lookById, normalizeLook } from './looks.js';

const COMPOSITION_ID = 'StoryForge';
const MEDIA_HOST = 'http://127.0.0.1';
let cachedBundle = null;

export function mediaBase() {
  return `${MEDIA_HOST}:${process.env.PORT || 3005}`;
}

export function absoluteMedia(url) {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${mediaBase()}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function getServeUrl(onProgress) {
  if (cachedBundle) return cachedBundle;
  const entryPoint = path.join(ROOT_DIR, 'remotion', 'src', 'index.tsx');
  if (!fs.existsSync(entryPoint)) throw new Error('Entry Remotion tidak ditemukan: ' + entryPoint);
  cachedBundle = await bundle({
    entryPoint,
    onProgress: (percent) => onProgress?.(percent),
  });
  return cachedBundle;
}

export function buildRenderProps(project, preset, settings) {
  const storyboard = project.storyboard ?? { scenes: [] };
  const rawScenes = project.scenes?.length ? project.scenes : storyboard.scenes ?? [];

  // Gaya visual (look) adalah overlay saat render: filter dan kamera look
  // tidak pernah menimpa data storyboard di database, sehingga pengguna masih
  // bisa mengedit kamera per scene tanpa kehilangan setelan sebelumnya.
  const look = lookById(normalizeLook(project.look));
  const scenes = look.camera
    ? rawScenes.map((scene) => ({ ...scene, camera: look.camera }))
    : rawScenes;
  const effectiveFilter = look.filter ?? project.filter ?? 'none';

  const vttPath = path.join(PROJECTS_DIR, project.id, 'narasi.vtt');
  const vttText = project.vttUrl && fs.existsSync(vttPath) ? fs.readFileSync(vttPath, 'utf8') : null;
  return {
    storyboard: { ...storyboard, scenes },
    filter: effectiveFilter,
    atmosphere: project.atmosphere ?? 'none',
    vttText,
    brandPreset: preset
      ? {
        name: preset.name,
        subtitleTemplate: preset.subtitleTemplate,
        palette: preset.palette,
        font: preset.font,
        highlights: preset.highlights,
      }
      : null,
    audioUrl: absoluteMedia(project.audioUrl),
    vttUrl: absoluteMedia(project.vttUrl),
    bgmUrl: absoluteMedia(project.bgmUrl),
    bgmVolume: Number(settings.tts?.bgmVolume ?? 0.15),
    fadeOut: Number(settings.tts?.fadeOut ?? 2),
    width: Number(settings.render?.width ?? 1080),
    height: Number(settings.render?.height ?? 1920),
    fps: Number(settings.render?.fps ?? 30),
  };
}

export function totalDuration(scenes) {
  const sum = scenes.reduce((total, scene) => total + Number(scene.duration || 0), 0);
  return sum > 0 ? sum : 30;
}

export async function startRender({ project, preset, io }) {
  const settings = { tts: getSetting('tts'), render: getSetting('render') };
  const jobId = uid();
  const job = {
    id: jobId,
    status: 'queued',
    progress: 0,
    stage: 'queued',
    message: 'Menunggu antrean render',
  };
  q.run(
    `INSERT INTO render_jobs (id, project_id, user_id, status, progress, stage, message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    jobId, project.id, project.userId, job.status, job.progress, job.stage, job.message, nowIso(),
  );
  q.run('UPDATE projects SET status = ?, error = NULL, updated_at = ? WHERE id = ?', 'rendering', nowIso(), project.id);

  const emit = (payload) => {
    io?.to(`user:${project.userId}`).emit('render:progress', { jobId, projectId: project.id, ...payload });
  };

  const run = async () => {
    const update = (patch) => {
      const fields = Object.entries(patch);
      q.run(
        `UPDATE render_jobs SET ${fields.map(([key]) => `${key} = ?`).join(', ')} WHERE id = ?`,
        ...fields.map(([, value]) => value),
        jobId,
      );
    };

    try {
      update({ status: 'running', started_at: nowIso() });
      const props = buildRenderProps(project, preset, settings);
      const projectDir = path.join(PROJECTS_DIR, project.id);
      fs.mkdirSync(projectDir, { recursive: true });
      const outputLocation = path.join(projectDir, 'output.mp4');
      if (fs.existsSync(outputLocation)) fs.rmSync(outputLocation);

      const serveUrl = await getServeUrl((percent) => {
        const ratio = percent > 1 ? percent / 100 : percent;
        const pct = Math.min(8, Math.max(0, Math.round(ratio * 8)));
        update({ stage: 'bundling', progress: pct, message: 'Menyiapkan komponen video' });
        emit({ stage: 'bundling', percent: pct, message: 'Menyiapkan komponen video' });
      });

      const browserExecutable = process.env.REMOTION_BROWSER || undefined;
      const composition = await selectComposition({
        serveUrl,
        id: COMPOSITION_ID,
        inputProps: props,
        browserExecutable,
      });

      let lastEmit = 0;
      await renderMedia({
        composition,
        serveUrl,
        codec: settings.render?.codec === 'h264' ? 'h264' : settings.render?.codec ?? 'h264',
        crf: Number(settings.render?.crf ?? 18),
        concurrency: Number(settings.render?.concurrency ?? 4),
        outputLocation,
        inputProps: props,
        browserExecutable,
        onProgress: ({ progress }) => {
          const percent = Math.min(99, Math.round(progress * 100));
          const now = Date.now();
          if (now - lastEmit < 400 && progress < 1) return;
          lastEmit = now;
          update({ stage: 'rendering', progress: percent, message: 'Merender frame video' });
          emit({ stage: 'rendering', percent, message: 'Merender frame video' });
        },
      });

      if (!fs.existsSync(outputLocation)) throw new Error('renderMedia selesai tanpa output.mp4.');
      const outputUrl = `/media/projects/${project.id}/output.mp4`;
      update({
        status: 'done',
        progress: 100,
        stage: 'done',
        message: 'Render selesai',
        output: outputUrl,
        finished_at: nowIso(),
      });
      q.run(
        'UPDATE projects SET status = ?, output_url = ?, updated_at = ? WHERE id = ?',
        'completed', outputUrl, nowIso(), project.id,
      );
      emit({ stage: 'done', percent: 100, message: 'Render selesai', outputUrl });
      io?.to(`user:${project.userId}`).emit('project:updated', { projectId: project.id });
    } catch (error) {
      const message = String(error?.message ?? error);
      update({ status: 'error', stage: 'error', message, finished_at: nowIso() });
      q.run('UPDATE projects SET status = ?, error = ?, updated_at = ? WHERE id = ?', 'error', message, nowIso(), project.id);
      emit({ stage: 'error', percent: 0, message });
      io?.to(`user:${project.userId}`).emit('project:updated', { projectId: project.id });
      console.error('[render] failed', message);
    }
  };

  run();
  return job;
}
