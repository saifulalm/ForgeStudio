import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));

export const ROOT_DIR = path.resolve(SRC_DIR, '..', '..');
export const WORKSPACE_DIR = path.join(ROOT_DIR, 'workspace');
export const PROJECTS_DIR = path.join(WORKSPACE_DIR, 'projects');
export const BGM_DIR = path.join(WORKSPACE_DIR, 'bgm');
export const SCRIPTS_DIR = path.join(ROOT_DIR, 'scripts');
export const DB_PATH = path.join(WORKSPACE_DIR, 'storyforge.db');

for (const dir of [WORKSPACE_DIR, PROJECTS_DIR, BGM_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL,
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    user_agent TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS brand_presets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    subtitle_template TEXT NOT NULL,
    palette TEXT NOT NULL,
    font TEXT NOT NULL,
    highlights TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    mode TEXT NOT NULL,
    topic TEXT,
    source_script TEXT,
    duration INTEGER NOT NULL DEFAULT 60,
    brand_preset_id TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    storyboard TEXT,
    scenes TEXT,
    audio_url TEXT,
    vtt_url TEXT,
    bgm_url TEXT,
    output_url TEXT,
    error TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS render_jobs (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    progress REAL NOT NULL DEFAULT 0,
    stage TEXT,
    message TEXT,
    output TEXT,
    started_at TEXT,
    finished_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    actor_email TEXT,
    action TEXT NOT NULL,
    target TEXT,
    meta TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS server_errors (
    id TEXT PRIMARY KEY,
    method TEXT,
    path TEXT,
    status INTEGER NOT NULL DEFAULT 500,
    message TEXT,
    stack TEXT,
    user_id TEXT,
    actor_email TEXT,
    body TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS social_accounts (
    id TEXT PRIMARY KEY,
    platform TEXT NOT NULL,
    label TEXT NOT NULL,
    account_name TEXT NOT NULL,
    access_token TEXT,
    refresh_token TEXT,
    token_expires_at TEXT,
    config TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_by TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS social_posts (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    platform TEXT NOT NULL,
    account_id TEXT,
    caption TEXT,
    status TEXT NOT NULL DEFAULT 'queued',
    remote_id TEXT,
    remote_url TEXT,
    error TEXT,
    created_at TEXT NOT NULL,
    published_at TEXT
  );

  CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_jobs_project ON render_jobs(project_id);
  CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
  CREATE INDEX IF NOT EXISTS idx_errors_created ON server_errors(created_at);
  CREATE INDEX IF NOT EXISTS idx_posts_project ON social_posts(project_id);
  CREATE INDEX IF NOT EXISTS idx_posts_created ON social_posts(created_at);
`);

const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
if (!userColumns.includes('preferences')) {
  db.exec("ALTER TABLE users ADD COLUMN preferences TEXT NOT NULL DEFAULT '{}'");
}

export const q = {
  all(sql, ...params) {
    return db.prepare(sql).all(...params);
  },
  get(sql, ...params) {
    return db.prepare(sql).get(...params);
  },
  run(sql, ...params) {
    return db.prepare(sql).run(...params);
  },
};

export function nowIso() {
  return new Date().toISOString();
}

export function uid() {
  return crypto.randomUUID();
}

export function parseJson(value, fallback = null) {
  if (value === null || value === undefined || value === '') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export const SETTINGS_DEFAULTS = {
  general: {
    appName: 'StoryForge Studio',
    allowRegistration: true,
    tagline: 'Dari ide jadi film pendek vertikal.',
  },
  ai: {
    baseUrl: 'https://ai.bluepack.my.id/v1',
    apiKey: '',
    model: 'gpt-4o-mini',
    temperature: 0.8,
    maxTokens: 1600,
    systemPrompt:
      'Kamu adalah penulis naskah video pendek vertikal berbahasa Indonesia. ' +
      'Selalu balas dengan JSON valid tanpa penjelasan tambahan.',
  },
  tts: {
    voice: 'id-ID-ArdiNeural',
    rate: '+0%',
    pitch: '+0Hz',
    bgmFile: '',
    bgmVolume: 0.15,
    fadeOut: 2,
  },
  render: {
    width: 1080,
    height: 1920,
    fps: 30,
    codec: 'h264',
    crf: 18,
    concurrency: 4,
    pythonPath: 'python',
    ffmpegPath: 'ffmpeg',
    publicBaseUrl: '',
    youtubePrivacy: 'private',
  },
};

export function getSetting(key) {
  const row = q.get('SELECT value FROM settings WHERE key = ?', key);
  const stored = parseJson(row?.value, {});
  return { ...(SETTINGS_DEFAULTS[key] ?? {}), ...stored };
}

export function saveSetting(key, value) {
  const merged = key === 'ai'
    ? { ...getSetting(key), ...value }
    : { ...getSetting(key), ...(value ?? {}) };
  q.run(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key,
    JSON.stringify(merged),
  );
  return merged;
}

export function getBrandPresets() {
  return q.all('SELECT * FROM brand_presets ORDER BY name').map(mapBrandPreset);
}

export function getBrandPreset(id) {
  const row = q.get('SELECT * FROM brand_presets WHERE id = ?', id);
  return row ? mapBrandPreset(row) : null;
}

export function mapBrandPreset(row) {
  return {
    id: row.id,
    name: row.name,
    subtitleTemplate: row.subtitle_template,
    palette: parseJson(row.palette, {}),
    font: row.font,
    highlights: parseJson(row.highlights, {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapProject(row, { includeOwner = false } = {}) {
  if (!row) return null;
  const project = {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    mode: row.mode,
    topic: row.topic,
    sourceScript: row.source_script,
    duration: row.duration,
    brandPresetId: row.brand_preset_id,
    status: row.status,
    storyboard: parseJson(row.storyboard, null),
    scenes: parseJson(row.scenes, null),
    audioUrl: row.audio_url,
    vttUrl: row.vtt_url,
    bgmUrl: row.bgm_url,
    outputUrl: row.output_url,
    error: row.error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includeOwner) {
    project.ownerEmail = row.owner_email;
    project.ownerName = row.owner_name;
  }
  return project;
}
