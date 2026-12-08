import OpenAI from 'openai';
import { getSetting } from '../db.js';
import { normalizeStoryboard, splitScript, heuristicStoryboard, SKIES, ENVIRONMENTS, ACTORS, CAMERAS, MOODS } from './storyboard.js';

export function aiConfig() {
  const stored = getSetting('ai');
  return {
    baseUrl: process.env.OPENAI_BASE_URL || stored.baseUrl || 'https://api.openai.com/v1',
    apiKey: process.env.OPENAI_API_KEY || stored.apiKey || '',
    model: process.env.OPENAI_MODEL || stored.model || 'gpt-4o-mini',
    temperature: Number(stored.temperature ?? 0.8),
    maxTokens: Number(stored.maxTokens ?? 1600),
    systemPrompt: stored.systemPrompt,
    configured: Boolean(process.env.OPENAI_API_KEY || stored.apiKey),
  };
}

function clientFor(config) {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseUrl,
    timeout: 120_000,
    maxRetries: 0,
  });
}

function buildPrompt({ mode, topic, script, duration, preset, narrations }) {
  const visualRules = [
    `background: salah satu dari ${SKIES.join(', ')}`,
    `environment: salah satu dari ${ENVIRONMENTS.join(', ')}`,
    `actors: array dari ${ACTORS.join(', ')}`,
    `camera: salah satu dari ${CAMERAS.join(', ')}`,
    `mood: salah satu dari ${MOODS.join(', ')}`,
    'duration: angka detik (total semua scene harus ' + duration + ')',
    'highlightKeywords: maksimal 4 frasa penting',
  ];
  const brand = preset
    ? `Brand: ${preset.name}. Subjudul: ${preset.subtitleTemplate}. ${
      /pahlawan|islam|nabi/i.test(preset.name)
        ? 'Gunakan siluet tanpa wajah untuk tokoh, hormati adab dalam penggambaran.'
        : 'Nuansa horor gelap dan tegang.'
    }`
    : 'Gaya sinematik gelap.';

  if (mode === 'script' && narrations) {
    return [
      brand,
      'Petakan naskah berikut menjadi storyboard video vertikal. JANGAN mengubah narasi.',
      `Kembalikan tepat ${narrations.length} scene, urutannya sama dengan narasi di bawah.`,
      'Setiap scene WAJIB memakai "narration" persis seperti teks yang diberikan.',
      'Balas JSON: {"title": string, "summary": string, "scenes": [{"narration": string, "mood": string, "background": string, "environment": string, "actors": string[], "camera": string, "highlightKeywords": string[], "duration": number}]}',
      ...visualRules,
      'NARASI:',
      ...narrations.map((text, index) => `SCENE ${index + 1}: ${text}`),
    ].join('\n');
  }

  return [
    brand,
    `Tulis naskah video storytelling vertikal tentang: ${topic}.`,
    `Target durasi ${duration} detik. Buat tepat 7 scene, tiap scene 2-4 kalimat narasi bahasa Indonesia yang enak dibacakan.`,
    'Balas JSON: {"title": string, "summary": string, "scenes": [{"narration": string, "mood": string, "background": string, "environment": string, "actors": string[], "camera": string, "highlightKeywords": string[], "duration": number}]}',
    ...visualRules,
  ].join('\n');
}

async function requestStoryboard(config, prompt) {
  const client = clientFor(config);
  const completion = await client.chat.completions.create({
    model: config.model,
    temperature: Math.min(1.2, Math.max(0, config.temperature)),
    max_tokens: Math.min(8000, Math.max(256, config.maxTokens || 1600)),
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: config.systemPrompt || 'Balas hanya dengan JSON valid.' },
      { role: 'user', content: prompt },
    ],
  });
  const content = completion.choices?.[0]?.message?.content ?? '';
  return JSON.parse(content);
}

export async function generateStoryboard({ mode, topic, script, duration, preset }) {
  const config = aiConfig();
  const narrations = mode === 'script' ? splitScript(script, duration) : null;

  if (!config.configured) {
    if (mode !== 'script') {
      throw new Error('AI belum dikonfigurasi. Isi API key di Settings atau gunakan mode "Naskah sendiri".');
    }
    return { storyboard: heuristicStoryboard({ script, preset, duration }), source: 'heuristic' };
  }

  const prompt = buildPrompt({ mode, topic, script, duration, preset, narrations });
  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const raw = await requestStoryboard(config, prompt);
      const storyboard = normalizeStoryboard(raw, {
        preset,
        targetDuration: duration,
        lockedNarrations: narrations,
      });
      if (!storyboard.title) storyboard.title = topic ? String(topic).trim().slice(0, 90) : 'Storyboard tanpa judul';
      return { storyboard, source: 'ai' };
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`AI gagal menghasilkan storyboard valid: ${lastError?.message ?? 'unknown error'}`);
}

export async function testAiConnection() {
  const config = aiConfig();
  if (!config.apiKey) throw new Error('API key kosong.');
  const client = clientFor(config);
  const startedAt = Date.now();
  const completion = await client.chat.completions.create({
    model: config.model,
    max_tokens: 16,
    messages: [{ role: 'user', content: 'Balas dengan kata: OK' }],
  });
  return {
    model: completion.model ?? config.model,
    reply: completion.choices?.[0]?.message?.content?.trim() ?? '',
    baseUrl: config.baseUrl,
    latencyMs: Date.now() - startedAt,
    usage: completion.usage ?? null,
  };
}

export async function listAiModels() {
  const config = aiConfig();
  if (!config.apiKey) throw new Error('API key kosong.');
  const client = clientFor(config);
  const response = await client.models.list();
  const models = (response.data ?? [])
    .map((item) => item.id)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));
  return { baseUrl: config.baseUrl, models };
}

export async function previewStoryboard({ topic, duration = 30 }) {
  const config = aiConfig();
  if (!config.apiKey) throw new Error('API key belum diatur. Simpan API key di menu AI.');
  const startedAt = Date.now();
  const storyboard = await requestStoryboard(config, buildPrompt({ mode: 'topic', topic, duration, preset: null }));
  return {
    storyboard,
    latencyMs: Date.now() - startedAt,
    model: config.model,
  };
}
