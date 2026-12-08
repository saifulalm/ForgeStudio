import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PROJECTS_DIR, SCRIPTS_DIR, getSetting } from '../db.js';

export function runProcess(command, args, { timeoutMs = 15 * 60 * 1000, cwd } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Proses ${command} melewati batas waktu.`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(new Error(`Gagal menjalankan ${command}: ${error.message}`));
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

function friendlyTtsError(stderr) {
  if (/getaddrinfo|Could not resolve|Name or service not known|Connect call failed/i.test(stderr)) {
    return 'edge-tts tidak dapat menghubungi server Microsoft (jaringan diblokir). Buka akses ke speech.platform.bing.com lalu coba lagi.';
  }
  const line = stderr.split('\n').map((part) => part.trim()).filter(Boolean).pop();
  return line || 'edge-tts gagal membuat audio.';
}

export async function generateAudio(project, storyboard) {
  const settings = getSetting('tts');
  const projectDir = path.join(PROJECTS_DIR, project.id);
  fs.mkdirSync(projectDir, { recursive: true });

  const scenes = storyboard.scenes ?? [];
  if (scenes.length === 0) throw new Error('Storyboard belum memiliki scene.');

  const textPath = path.join(projectDir, 'narasi.txt');
  const scenesInPath = path.join(projectDir, 'scenes-in.json');
  fs.writeFileSync(textPath, scenes.map((scene) => scene.narration).join('\n\n'), 'utf8');
  fs.writeFileSync(scenesInPath, JSON.stringify(scenes.map((scene) => ({
    narration: scene.narration,
    mood: scene.mood,
    background: scene.background,
    environment: scene.environment,
    actors: scene.actors,
    camera: scene.camera,
    highlightKeywords: scene.highlightKeywords,
  })), null, 2), 'utf8');

  const python = settings.pythonPath || 'python';
  const script = path.join(SCRIPTS_DIR, 'generate_tts.py');
  const result = await runProcess(python, [
    script,
    '--text-file', textPath,
    '--scenes-file', scenesInPath,
    '--out-dir', projectDir,
    '--voice', settings.voice || 'id-ID-ArdiNeural',
    '--rate', settings.rate || '+0%',
    '--pitch', settings.pitch || '+0Hz',
  ], { cwd: PROJECTS_DIR });

  if (result.code !== 0) {
    let detail = result.stderr;
    try {
      const parsed = JSON.parse(result.stdout.trim().split('\n').pop());
      if (parsed.error) detail = parsed.error;
    } catch { /* stdout bukan JSON */ }
    throw new Error(friendlyTtsError(detail));
  }

  let parsed;
  try {
    parsed = JSON.parse(result.stdout.trim().split('\n').pop());
  } catch {
    throw new Error('Output generate_tts.py tidak bisa dibaca.');
  }

  const rawMp3 = path.join(projectDir, 'narasi.mp3');
  const encodedMp3 = path.join(projectDir, 'narasi-encoded.mp3');
  if (!fs.existsSync(rawMp3)) throw new Error('File narasi.mp3 tidak dihasilkan.');

  const ffmpeg = settings.ffmpegPath || 'ffmpeg';
  const encode = await runProcess(ffmpeg, [
    '-y', '-i', rawMp3,
    '-ar', '44100', '-ac', '2', '-b:a', '192k',
    encodedMp3,
  ], { timeoutMs: 5 * 60 * 1000 });
  if (encode.code !== 0) throw new Error(`FFmpeg gagal: ${encode.stderr.split('\n').slice(-2).join(' ')}`);
  fs.renameSync(encodedMp3, rawMp3);

  const scenesPath = path.join(projectDir, 'scenes.json');
  const timedScenes = JSON.parse(fs.readFileSync(scenesPath, 'utf8'));

  return {
    audioUrl: `/media/projects/${project.id}/narasi.mp3`,
    vttUrl: `/media/projects/${project.id}/narasi.vtt`,
    duration: parsed.duration ?? timedScenes.reduce((sum, scene) => sum + scene.duration, 0),
    scenes: timedScenes,
  };
}

export async function probeVoice() {
  const settings = getSetting('tts');
  const dir = path.join(PROJECTS_DIR, '_voice-test');
  fs.mkdirSync(dir, { recursive: true });
  const textPath = path.join(dir, 'test.txt');
  const scenesPath = path.join(dir, 'test-scenes.json');
  fs.writeFileSync(textPath, 'Halo, ini tes suara StoryForge Studio.', 'utf8');
  fs.writeFileSync(scenesPath, JSON.stringify([{ narration: 'Halo, ini tes suara StoryForge Studio.' }]), 'utf8');
  const result = await runProcess(settings.pythonPath || 'python', [
    path.join(SCRIPTS_DIR, 'generate_tts.py'),
    '--text-file', textPath,
    '--scenes-file', scenesPath,
    '--out-dir', dir,
    '--voice', settings.voice,
    '--rate', settings.rate,
    '--pitch', settings.pitch,
  ]);
  if (result.code !== 0) throw new Error(friendlyTtsError(result.stderr));
  return { audioUrl: '/media/projects/_voice-test/narasi.mp3' };
}
