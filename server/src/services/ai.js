import OpenAI from 'openai';
import { getSetting, getUserAiSettings } from '../db.js';
import { normalizeStoryboard, splitScript, heuristicStoryboard, cleanNarrationText, SKIES, ENVIRONMENTS, ACTORS, CAMERAS, MOODS } from './storyboard.js';

export const AI_PROVIDERS = ['openai', 'anthropic'];

const ANTHROPIC_DEFAULTS = {
  baseUrl: 'https://ai.bluepack.my.id/anthropic',
  model: 'claude-sonnet-4-5',
};

export const MODEL_CATALOG = {
  anthropic: [
    'auto',
    'claude-fable-5-2',
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-opus-4-5',
    'claude-sonnet-4-5',
    'claude-haiku-4-5',
    'claude-opus-4-1',
    'claude-sonnet-4-20250514',
    'claude-3-7-sonnet-latest',
    'claude-3-5-sonnet-latest',
    'claude-3-5-haiku-latest',
  ],
  openai: [
    'auto',
    'gpt-5',
    'gpt-5-mini',
    'gpt-5-nano',
    'gpt-4.1',
    'gpt-4.1-mini',
    'gpt-4o',
    'gpt-4o-mini',
    'o3',
    'o3-pro',
    'o3-mini',
    'o4-mini',
  ],
};

/**
 * Model yang dilaporkan reasoning/thinking dan perlu `reasoning_effort`.
 * Dipakai untuk menentukan apakah parameter effort dikirim ke API.
 */
export const REASONING_MODEL_PATTERN = /^(o\d|gpt-5)/i;

export const REASONING_EFFORTS = ['low', 'medium', 'high'];

/**
 * Pola nama model yang menandakan model-chat kuat. Dipakai untuk memilih
 * model cadangan dari daftar remote ketika nama tier tidak cocok persis
 * (gateway memakai namespace, mis. "copilot-ku/GPT-5.5").
 */
export const STRONG_MODEL_HINT = /(opus|sonnet|fable|gpt-5|gpt-4\.1|o3-pro|deepseek|qwen|kimi|glm)/i;

/**
 * Pola nama model yang biasanya gratis / tidak butuh kredit top-up.
 * Model seperti ini dipakai lebih dulu sebagai cadangan karena model
 * berbayar sering membalas 402 "Credits Required".
 */
export const FREE_MODEL_HINT = /(:free$|\bfree\b|free-|uncensored|kilo-auto)/i;

/**
 * Prefiks gateway yang andal untuk model gratis. Namespace "openrouter/*"
 * di gateway ini sering membalas 429 atau body kosong, sedangkan "kc/*"
 * (kilo) konsisten mengembalikan JSON. Model dari prefiks yang andal
 * didahulukan sebagai cadangan.
 */
export const RELIABLE_MODEL_PREFIX = /^kc\//i;

/**
 * Urutan model dari yang paling kuat ke paling ringan untuk masing-masing
 * provider. Dipakai untuk memilih model terbaik secara otomatis saat
 * pengguna memilih mode "Otomatis (terbaik)".
 *
 * Peringkat mempertimbangkan: kualitas narasi/cerita (kelengkapan adegan,
 * konsistensi antar scene), kedalaman penalaran, dan kemampuan mengikuti
 * skema JSON secara ketat.
 */
export const MODEL_QUALITY_TIER = {
  anthropic: [
    'claude-opus-5-5',
    'claude-opus-4-5',
    'claude-fable-5-2',
    'claude-opus-4-1',
    'claude-sonnet-5-5',
    'claude-sonnet-4-5',
    'claude-sonnet-4-20250514',
    'claude-3-7-sonnet-latest',
    'claude-3-5-sonnet-latest',
    'claude-haiku-4-5',
    'claude-3-5-haiku-latest',
  ],
  openai: [
    'gpt-5',
    'o3-pro',
    'o3',
    'gpt-4.1',
    'o4-mini',
    'gpt-5-mini',
    'gpt-4.1-mini',
    'gpt-4o',
    'gpt-4o-mini',
    'o3-mini',
    'gpt-5-nano',
  ],
};

/** Model yang dianggap paling kuat untuk storytelling sinematik. */
export const BEST_MODELS = {
  anthropic: 'claude-opus-5-5',
  openai: 'gpt-5',
};

/**
 * Pilih model terbaik untuk provider tertentu.
 *
 * Urutan prioritas:
 *  1. Model yang dikonfigurasi user (kalau ada) -> dipakai apa adanya.
 *  2. Model terkuat yang benar-benar tersedia di endpoint remote.
 *  3. Model terkuat dari katalog bawaan.
 *
 * @param {string} provider
 * @param {string} configured model dari settings user
 * @param {string[]} available model yang dikembalikan endpoint remote
 * @returns {string}
 */
export function pickBestModel(provider, configured, available = []) {
  const tier = MODEL_QUALITY_TIER[provider] ?? [];
  if (configured && configured !== 'auto') return configured;
  const remote = new Set(available);
  for (const model of tier) {
    if (remote.size === 0 || remote.has(model)) return model;
  }
  return tier[0] ?? BEST_MODELS[provider] ?? configured ?? 'gpt-4o-mini';
}

/**
 * Daftar model cadangan: bila model utama gagal (rate limit, error gateway,
 * atau model tidak dikenal), coba model berikutnya yang lebih ringan.
 *
 * @returns {string[]}
 */
export function modelFallbackLadder(provider, configured, available = []) {
  const tier = MODEL_QUALITY_TIER[provider] ?? [];
  const ordered = [];
  const remote = new Set(available);
  const add = (model) => {
    if (model && !ordered.includes(model)) ordered.push(model);
  };

  // 1) Model yang dikonfigurasi user (dipakai apa adanya).
  const primary = pickBestModel(provider, configured, available);
  add(primary);

  // Kumpulan kandidat: [model, prioritas]
  //   1 = gratis & prefiks andal ("kc/*")   -> paling andal
  //   2 = gratis (namespace lain)
  //   3 = tier, nama persis sama
  //   4 = tier, nama ber-namespace ("kc/openai/gpt-5")
  //   5 = tier/remote berpetunjuk "kuat"
  //
  // Urutan ini penting: gateway membalas 402 "Credits Required" untuk model
  // berbayar, jadi model gratis harus diutamakan sebelum model tier.
  // Tanpa ini, storyboard gagal walau model gratis tersedia.
  const candidates = [];
  const push = (model, rank) => {
    if (!model) return;
    if (candidates.some((c) => c.model === model)) return;
    candidates.push({ model, rank });
  };

  if (remote.size > 0) {
    // Tier 0: "kilo-auto/free" — router gratis yang paling konsisten
    // mengembalikan JSON valid di gateway ini.
    for (const id of remote) {
      if (/kilo-auto\/free$/i.test(String(id))) push(id, 0);
    }
    for (const id of remote) {
      const free = FREE_MODEL_HINT.test(String(id));
      const reliable = RELIABLE_MODEL_PREFIX.test(String(id));
      if (free && reliable) push(id, 1);
      else if (free) push(id, 2);
    }
  }
  for (const model of tier) {
    if (remote.size === 0 || remote.has(model)) push(model, 3);
  }
  if (remote.size > 0) {
    for (const model of tier) {
      const base = model.toLowerCase();
      const match = [...remote].find((id) => {
        const lower = String(id).toLowerCase();
        return lower.endsWith(`/${base}`) || lower.endsWith(`-${base}`);
      });
      if (match) push(match, 4);
    }
  }
  if (remote.size > 0) {
    for (const id of remote) {
      if (STRONG_MODEL_HINT.test(String(id))) push(id, 5);
    }
  }

  candidates.sort((a, b) => a.rank - b.rank);
  for (const candidate of candidates) add(candidate.model);

  return ordered.slice(0, 4);
}

export function clampThinkingBudget(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 4000;
  return Math.min(16000, Math.max(1024, Math.round(number)));
}

export function aiConfig(userId) {
  const stored = getSetting('ai');
  const personal = userId ? getUserAiSettings(userId) : null;
  const anthropicGlobal = stored.anthropic ?? {};
  const provider = AI_PROVIDERS.includes(personal?.provider) ? personal.provider
    : AI_PROVIDERS.includes(stored.provider) ? stored.provider : 'openai';
  const isAnthropic = provider === 'anthropic';
  const baseUrl = isAnthropic
    ? (personal?.baseUrl || process.env.ANTHROPIC_BASE_URL || anthropicGlobal.baseUrl || ANTHROPIC_DEFAULTS.baseUrl)
    : (personal?.baseUrl || process.env.OPENAI_BASE_URL || stored.baseUrl || 'https://api.openai.com/v1');
  const apiKey = isAnthropic
    ? (personal?.apiKey || process.env.ANTHROPIC_AUTH_TOKEN || anthropicGlobal.apiKey || '')
    : (personal?.apiKey || process.env.OPENAI_API_KEY || stored.apiKey || '');
  // Model 'auto' berarti: pakai model terkuat untuk provider ini.
  const rawModel = isAnthropic
    ? (personal?.model || anthropicGlobal.model || ANTHROPIC_DEFAULTS.model)
    : (process.env.OPENAI_MODEL || personal?.model || stored.model || 'gpt-4o-mini');
  const model = rawModel === 'auto'
    ? pickBestModel(provider, null, [])
    : rawModel;
  const globalThinking = stored.thinking ?? {};
  const thinkingEnabled = personal?.thinkingEnabled ?? Boolean(globalThinking.enabled);
  const thinkingBudget = clampThinkingBudget(
    personal?.thinkingBudget ?? globalThinking.budgetTokens ?? 4000,
  );
  const reasoningEffort = String(
    personal?.reasoningEffort ?? stored.reasoningEffort ?? '',
  ).toLowerCase();
  return {
    provider,
    baseUrl,
    apiKey,
    model,
    temperature: Number(personal?.temperature ?? stored.temperature ?? 0.8),
    maxTokens: Number(personal?.maxTokens ?? stored.maxTokens ?? 1600),
    thinking: { enabled: thinkingEnabled, budgetTokens: thinkingBudget },
    reasoningEffort: REASONING_EFFORTS.includes(reasoningEffort) ? reasoningEffort : '',
    systemPrompt: stored.systemPrompt,
    configured: Boolean(apiKey),
    scope: personal?.apiKey ? 'personal' : 'global',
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

function anthropicEndpoint(baseUrl, suffix) {
  const base = String(baseUrl || '').replace(/\/+$/, '');
  return /\/v1$/.test(base) ? `${base}${suffix}` : `${base}/v1${suffix}`;
}

function anthropicHeaders(apiKey) {
  return {
    'content-type': 'application/json',
    'x-api-key': apiKey,
    authorization: `Bearer ${apiKey}`,
    'anthropic-version': '2023-06-01',
  };
}

async function anthropicRequest(config, { system, messages, maxTokens, temperature, tools, toolChoice }) {
  const tokenLimit = Math.min(16000, Math.max(64, Number(maxTokens) || 1024));
  const budget = Math.min(clampThinkingBudget(config.thinking?.budgetTokens), Math.max(1024, tokenLimit - 4096));
  const useThinking = Boolean(config.thinking?.enabled) && tokenLimit > budget + 512;
  const body = {
    model: config.model,
    max_tokens: tokenLimit,
    ...(system ? { system } : {}),
    ...(tools ? { tools } : {}),
    ...(toolChoice ? { tool_choice: toolChoice } : {}),
    messages,
  };
  if (useThinking) {
    body.thinking = { type: 'enabled', budget_tokens: Math.min(budget, tokenLimit - 1) };
  } else {
    body.temperature = Math.min(1, Math.max(0, Number(temperature ?? 0.7)));
  }
  const response = await fetch(anthropicEndpoint(config.baseUrl, '/messages'), {
    method: 'POST',
    headers: anthropicHeaders(config.apiKey),
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await response.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    data = { raw: text };
  }
  if (!response.ok) {
    const detail = typeof data?.error === 'string' ? data.error
      : data?.error?.message || data?.message || String(text).slice(0, 180) || `HTTP ${response.status}`;
    throw new Error(`Anthropic ${response.status}: ${detail}`);
  }
  const blocks = Array.isArray(data.content) ? data.content : [];
  const reply = blocks.filter((block) => block?.type === 'text').map((block) => block.text).join('');
  const toolBlock = blocks.find((block) => block?.type === 'tool_use' && block?.input);
  return {
    reply,
    toolInput: toolBlock?.input ?? null,
    stopReason: data.stop_reason ?? null,
    model: data.model ?? config.model,
    usage: data.usage ?? null,
  };
}

export function escapeControlChars(json) {
  let out = '';
  let inString = false;
  let escaped = false;
  for (const ch of json) {
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        out += code === 10 ? '\\n' : code === 13 ? '\\r' : code === 9 ? '\\t' : `\\u${code.toString(16).padStart(4, '0')}`;
        continue;
      }
      out += ch;
    } else if (ch === '"') {
      inString = true;
      out += ch;
    } else {
      out += ch;
    }
  }
  return out;
}

function extractBalancedObjects(text) {
  const objects = [];
  let depth = 0;
  let startIndex = -1;
  let inString = false;
  let escaped = false;
  for (let index = 0; index < text.length; index += 1) {
    const ch = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      if (depth === 0) startIndex = index;
      depth += 1;
    } else if (ch === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0 && startIndex >= 0) {
        objects.push(text.slice(startIndex, index + 1));
        startIndex = -1;
      }
    }
  }
  return objects.sort((a, b) => b.length - a.length);
}

function balanceJson(text) {
  let inString = false;
  let escaped = false;
  const stack = [];
  for (const ch of text) {
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{' || ch === '[') stack.push(ch);
    else if (ch === '}' || ch === ']') stack.pop();
  }
  let out = text.replace(/,\s*$/, '');
  if (inString) out += '"';
  for (let index = stack.length - 1; index >= 0; index -= 1) {
    out += stack[index] === '{' ? '}' : ']';
  }
  return out;
}

function normalizeQuotes(text) {
  return text
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/,\s*([}\]])/g, '$1');
}

export function parseJsonLoose(text) {
  const cleaned = String(text ?? '').replace(/```(?:json)?/gi, '').trim();
  if (!cleaned) {
    throw new Error('Respons model kosong. Coba kirim ulang atau naikkan Max tokens di Settings › AI.');
  }
  const candidates = [cleaned, ...extractBalancedObjects(cleaned)];
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) candidates.push(cleaned.slice(start, end + 1));

  let lastError = null;
  for (const candidate of candidates) {
    const base = escapeControlChars(candidate);
    const variants = [candidate, base, normalizeQuotes(base), balanceJson(normalizeQuotes(base))];
    for (const variant of variants) {
      try {
        return JSON.parse(variant);
      } catch (error) {
        lastError = error;
      }
    }
  }
  const snippet = cleaned.replace(/\s+/g, ' ').slice(0, 240);
  throw new Error(`Respons model bukan JSON valid (${lastError?.message ?? 'parse error'})${snippet ? `. Cuplikan: ${snippet}` : ''}`, {
    cause: lastError,
  });
}

const HAN_PATTERN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]/;
const HAN_GLOBAL = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u3040-\u30ff\uac00-\ud7af]+/g;

export function hasNonLatinScript(value) {
  return HAN_PATTERN.test(String(value ?? ''));
}

/**
 * Deteksi respons yang tercampur bahasa Inggris atau<think> bocor.
 * Model kadang membalas "Di tengah ...? Nope. ... SPECTACULAR? Hmm." — bukan
 * Bahasa Indonesia. Pola ini perlu ditolak agar model diminta menulis ulang.
 */
const ENGLISH_LEAK_PATTERNS = [
  /\b(?:nope|okay|okay\.|hmm|sure|here(?:'s| is) (?:the|a)\b)/i,
  /\b(?:SPECTACULAR|INCREDIBLE|AMAZING|WOW|HAHA)\b/i,
  /\?\s*(?:Nope|Hmm|Okay|Sure)\b/i,
  /\b(?:the|and|with|from|this|that|they|them|his|her)\b[^.]{0,40}\b(?:is|are|was|were|opens|standing|walks)\b/i,
];

export function hasEnglishLeak(value) {
  const text = String(value ?? '');
  return ENGLISH_LEAK_PATTERNS.some((pattern) => pattern.test(text));
}

export function stripNonLatinScript(value) {
  return String(value ?? '')
    .replace(HAN_GLOBAL, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function sanitizeStoryboardLanguage(storyboard) {
  if (!storyboard || typeof storyboard !== 'object') return storyboard;
  storyboard.title = stripNonLatinScript(storyboard.title);
  if (storyboard.summary) storyboard.summary = stripNonLatinScript(storyboard.summary);
  for (const scene of storyboard.scenes ?? []) {
    const narration = cleanNarrationText(scene.narration);
    const fallbackNarration = stripNonLatinScript(scene.narration);
    if (narration) scene.narration = narration;
    else if (fallbackNarration) scene.narration = fallbackNarration;
    if (scene.caption) scene.caption = stripNonLatinScript(scene.caption);
    if (Array.isArray(scene.highlightKeywords)) {
      scene.highlightKeywords = scene.highlightKeywords
        .map((keyword) => stripNonLatinScript(keyword))
        .filter(Boolean);
    }
  }
  return storyboard;
}

function buildPrompt({ mode, topic, script, duration, preset, narrations }) {
  const perScene = Math.max(3, Math.round(duration / 7));
  const visualRules = [
    `background: salah satu dari ${SKIES.join(', ')}`,
    `environment: salah satu dari ${ENVIRONMENTS.join(', ')}`,
    `actors: array dari ${ACTORS.join(', ')}`,
    `camera: salah satu dari ${CAMERAS.join(', ')}`,
    `mood: salah satu dari ${MOODS.join(', ')}`,
    'duration: angka detik (total semua scene harus ' + duration + ')',
    `durasi tiap scene sekitar ${perScene} detik`,
    'highlightKeywords: maksimal 4 frasa penting yang benar-benar muncul di narration',
    'Environment dan aktor harus berlanjut antar scene supaya cerita terasa satu kesatuan.',
  ];

  // Panduan sinematik: tanpa ini model cenderung memilih visual acak yang
  // tidak menyambung antar scene sehingga hasil render terasa generik.
  const cinematicRules = [
    'PANDUAN SINEKTIK (WAJIB DIPATUHI):',
    'Kontinuitas visual: bila scene berada di lokasi sama, gunakan background dan environment yang sama persis. Scene berikutnya boleh berganti lokasi, tapi gunakan environment yang cocok dengan mood adegan itu.',
    'Gerak kamera: gunakan slow_zoom_in, pan_left, pan_right, dolly_in, crane_up, handheld, atau ken_burns untuk adegan tenang; pakai micro_shake, scare_shake, whip_pan, zoom_punch, atau flash_teleport HANYA saat adegan tegang atau momen pengungkapan.',
    'Pencahayaan dan waktu: pilih background yang sesuai mood (bintang/malam untuk horor dan mistis, red_dawn atau maghrib_to_night untuk haru, arctic_tundra atau desert_dusk untuk epik).',
    'Aktor: pilih maksimal 2 aktor per scene dan pastikan konsisten (tokoh utama muncul lagi di scene berikutnya).',
    'Mood harus mengikuti alur cerita: mulai tenang, naikkan ketegangan di tengah, klimaks di scene 4-5, lalu rehat di penutup.',
    'Visual yang dipilih harus sesuai isi adegan, bukan sekadar hiasan.',
    'Setiap scene harus punya satu ide visual yang jelas dan bisa digambar, bukan deskripsi abstrak.',
  ];
  const brand = preset
    ? `Brand: ${preset.name}. Subjudul: ${preset.subtitleTemplate}. ${
      /pahlawan|islam|nabi/i.test(preset.name)
        ? 'Gunakan siluet tanpa wajah untuk tokoh, hormati adab dalam penggambaran.'
        : 'Nuansa horor gelap dan tegang.'
    }`
    : 'Gaya sinematik gelap.';

  const languageRule = 'SEMUA teks (title, summary, narration, caption, highlightKeywords) WAJIB Bahasa Indonesia baku. DILARANG memakai aksara Mandarin/Han, Jepang, atau Korea, dan dilarang menyisipkan kata asing yang tidak perlu.';
  const storyRules = [
    'STRUKTUR 7 SCENE (alur maju, sebab-akibat, tanpa lompat waktu):',
    'SCENE 1: pembuka yang mengunci perhatian, munculkan pertanyaan atau adegan misterius.',
    'SCENE 2-3: kenalkan tokoh, tempat, dan konflik yang mulai terasa.',
    'SCENE 4-5: puncak ketegangan, keputusan penting, atau kejadian yang mengubah arah cerita.',
    'SCENE 6: akibat dari puncak, suasana berubah menuju penyelesaian.',
    'SCENE 7: penutup yang menenangkan dan menyampaikan pesan cerita.',
    'Narasi tiap scene 2-3 kalimat pendek (sekitar 25-45 kata), kalimat aktif, enak dibacakan dengan suara tenang.',
    'Jangan mengulang kalimat atau adegan; setiap scene wajib memajukan cerita.',
    'Judul 3-8 kata yang menggambarkan inti cerita; summary 1-2 kalimat tanpa spoiler berlebihan.',
  ];
  if (mode === 'script' && narrations) {
    return [
      brand,
      languageRule,
      'Petakan naskah berikut menjadi storyboard video vertikal. JANGAN mengubah, memotong, atau menambah narasi.',
      `Kembalikan tepat ${narrations.length} scene, urutannya sama dengan narasi di bawah.`,
      'Setiap scene WAJIB memakai "narration" persis seperti teks yang diberikan.',
      'Pilih visual (background, environment, actors, camera, mood) yang melanjutkan suasana antar scene.',
      'Balas JSON: {"title": string, "summary": string, "scenes": [{"narration": string, "mood": string, "background": string, "environment": string, "actors": string[], "camera": string, "highlightKeywords": string[], "duration": number}]}',
      ...visualRules,
      ...cinematicRules,
      'NARASI:',
      ...narrations.map((text, index) => `SCENE ${index + 1}: ${text}`),
    ].join('\n');
  }

  return [
    brand,
    languageRule,
    `Tulis naskah video storytelling vertikal tentang: ${topic}.`,
    `Target durasi ${duration} detik, tepat 7 scene.`,
    ...storyRules,
    'Balas JSON: {"title": string, "summary": string, "scenes": [{"narration": string, "mood": string, "background": string, "environment": string, "actors": string[], "camera": string, "highlightKeywords": string[], "duration": number}]}',
    ...visualRules,
    ...cinematicRules,
  ].join('\n');
}

const STORYBOARD_TOOL = {
  name: 'emit_storyboard',
  description: 'Kirim storyboard final sebagai argumen terstruktur. Jangan menulis teks lain.',
  input_schema: {
    type: 'object',
    additionalProperties: true,
    properties: {
      title: { type: 'string' },
      scenes: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: true,
          properties: {
            narration: { type: 'string' },
            caption: { type: 'string' },
            background: { type: 'string' },
            environment: { type: 'string' },
            actors: { type: 'array', items: { type: 'string' } },
            camera: { type: 'string' },
            mood: { type: 'string' },
            duration: { type: 'number' },
            highlightKeywords: { type: 'array', items: { type: 'string' } },
            customSvgPaths: { type: 'array', items: { type: 'object', additionalProperties: true } },
          },
          required: ['narration'],
        },
      },
    },
    required: ['scenes'],
  },
};

async function requestStoryboard(config, prompt) {
  if (config.provider === 'anthropic') {
    const baseTokens = Math.min(16000, Math.max(12000, Number(config.maxTokens) || 0));
    const tokenLimit = config.thinking?.enabled
      ? Math.min(16000, Math.max(baseTokens, clampThinkingBudget(config.thinking.budgetTokens) + 4000))
      : baseTokens;
    const result = await anthropicRequest(config, {
      system: config.systemPrompt || 'Balas hanya dengan JSON valid tanpa penjelasan.',
      messages: [{ role: 'user', content: prompt }],
      maxTokens: tokenLimit,
      temperature: Math.min(1, Math.max(0, config.temperature)),
      tools: [STORYBOARD_TOOL],
      toolChoice: { type: 'tool', name: 'emit_storyboard' },
    });
    if (result.toolInput && typeof result.toolInput === 'object') {
      if (result.toolInput.scenes || result.toolInput.storyboard) return result.toolInput;
    }
    if (result.stopReason === 'max_tokens') {
      throw new Error('Respons terpotong karena kehabisan token (stop_reason=max_tokens). Naikkan Max tokens di Settings › AI.');
    }
    return parseJsonLoose(result.reply);
  }
  const client = clientFor(config);
  const effort = config.reasoningEffort;
  const reasoning = effort && REASONING_MODEL_PATTERN.test(config.model)
    ? { reasoning_effort: effort }
    : {};
  const completion = await client.chat.completions.create({
    model: config.model,
    ...(reasoning.reasoning_effort ? {} : { temperature: Math.min(1.2, Math.max(0, config.temperature)) }),
    max_tokens: Math.min(16000, Math.max(5000, config.maxTokens || 1600)),
    ...reasoning,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: config.systemPrompt || 'Balas hanya dengan JSON valid.' },
      { role: 'user', content: prompt },
    ],
  });
  const choice = completion.choices?.[0] ?? {};
  const content = choice.message?.content ?? '';
  const finishReason = choice.finish_reason ?? completion.choices?.[0]?.finish_reason ?? null;
  const usage = completion.usage ?? null;
  if (!content || !content.trim()) {
    const detail = finishReason ? `respons terpotong (finish_reason=${finishReason})` : 'respons kosong';
    const used = usage ? ` (completion_tokens=${usage.completion_tokens ?? '?'})` : '';
    throw new Error(`Model tidak mengirim teks: ${detail}${used}. Coba naikkan Max tokens di Settings › AI.`);
  }
  if (finishReason === 'length') {
    throw new Error(`Respons terpotong karena kehabisan token (completion_tokens=${usage?.completion_tokens ?? '?'}). Naikkan Max tokens di Settings › AI atau kecilkan durasi.`);
  }
  // Guard aksara non-Latin dijalankan di sini, pada teks RAW. Kalau baru
  // diperiksa setelah sanitize, karakter Korea/Cina sudah dihapus dan
  // kalimat campuran seperti "Di tengah <aksara Korea>? Nope." lolos sebagai
  // narasi Indonesia yang sah.
  if (hasNonLatinScript(content)) {
    throw new Error('Respons memakai aksara non-Latin (Mandarin/Jepang/Korea). Ulangi dalam Bahasa Indonesia.');
  }
  if (hasEnglishLeak(content)) {
    throw new Error('Respons tercampur bahasa Inggris. Ulangi dalam Bahasa Indonesia.');
  }
  return parseJsonLoose(content);
}

export async function generateStoryboard({ mode, topic, script, duration, preset, userId }) {
  let config = aiConfig(userId);
  const narrations = mode === 'script' ? splitScript(script, duration) : null;

  if (!config.configured) {
    if (mode !== 'script') {
      throw new Error('AI belum dikonfigurasi. Isi API key di Settings atau gunakan mode "Naskah sendiri".');
    }
    return { storyboard: heuristicStoryboard({ script, preset, duration }), source: 'heuristic' };
  }

  const prompt = buildPrompt({ mode, topic, script, duration, preset, narrations });
  const strictPrompt = `${prompt}

PENTING: balas HANYA satu objek JSON valid. Tanpa markdown, tanpa penjelasan. Gunakan tanda kutip ganda dan escape newline sebagai \\n di dalam string. Semua teks WAJIB Bahasa Indonesia; jangan memakai aksara Mandarin, Jepang, atau Korea.`;

  // Model cadangan: bila model utama gagal (model tidak dikenal di gateway,
  // rate limit, atau error sementara), coba model berikutnya yang lebih ringan
  // alih-alih langsung menyerah.
  let availableModels = [];
  try {
    availableModels = (await listAiModels(userId)).models ?? [];
  } catch {
    // Daftar model tidak bisa diambil (gateway tanpa /models) -> pakai katalog.
  }
  const ladder = modelFallbackLadder(config.provider, config.model, availableModels);

  let lastError = null;
  for (const model of ladder) {
    let modelFailed = false;
    for (let retry = 1; retry <= 3 && !modelFailed; retry += 1) {
      // Prompt ketat dipakai setelah percobaan pertama model ini gagal, dan
      // tetap dipakai untuk model berikutnya (percobaan sebelumnya sudah gagal).
      const attemptPrompt = retry === 1 && !lastError ? prompt : strictPrompt;
      const attemptConfig = { ...config, model };
      try {
        const raw = await requestStoryboard(attemptConfig, attemptPrompt);
        // Aksara non-Latin selalu dianggap kegagalan: model perlu diminta
        // menulis ulang dalam Bahasa Indonesia, bukan diterimaDiam-diam.
        if (hasNonLatinScript(JSON.stringify(raw))) {
          throw new Error('Respons memakai aksara non-Latin (Mandarin/Jepang/Korea). Ulangi dalam Bahasa Indonesia.');
        }
        const storyboard = normalizeStoryboard(sanitizeStoryboardLanguage(raw), {
          preset,
          targetDuration: duration,
          lockedNarrations: narrations,
        });
        if (!storyboard.title) storyboard.title = topic ? String(topic).trim().slice(0, 90) : 'Storyboard tanpa judul';
        if (mode === 'topic' && storyboard.scenes.length < 4) {
          throw new Error(`Model hanya menghasilkan ${storyboard.scenes.length} scene, cerita belum utuh. Ganti model di Settings > AI (mis. claude-sonnet-4-5).`);
        }
        return { storyboard, source: 'ai', model };
      } catch (error) {
        lastError = error;
        const message = String(error?.message ?? '');
        // Token habis: naikkan limit sekali lalu coba model berikutnya.
        if (retry === 1 && /kehabisan token|terpotong|max_tokens|length/i.test(message)) {
          config = { ...config, maxTokens: 16000 };
        }
        // Error fatal model (tidak dikenal / tidak tersedia) -> langsung model lain.
        // "404 No active credentials for provider" juga termasuk: gateway
        // merespon 404 saat model tidak punya kredensial upstream aktif.
        if (/model_not_found|does not exist|unknown model|not found in|invalid model|no active credentials/i.test(message)) {
          modelFailed = true;
          break;
        }
        // Narasi kosong / scene kurang: model ini tidak bisa mengikuti skema,
        // pindah ke model berikutnya lebih cepat daripada mengulang.
        if (/tidak memiliki narasi|scene, cerita belum utuh/i.test(message)) {
          modelFailed = true;
          break;
        }
        // Aksara non-Latin / tercampur bahasa: model ini tidak bisa
        // menulis Bahasa Indonesia, pindah ke model lain lebih cepat.
        if (/aksara non-Latin|tercampur bahasa Inggris/i.test(message)) {
          modelFailed = true;
          break;
        }
        // Model butuh kredit / provider salah: model ini tidak akan berhasil
        // percobaan berikutnya juga.
        if (/credits required|402|insufficient_quota|billing|credit balance/i.test(message)) {
          modelFailed = true;
          break;
        }
        if (/kehabisan token|terpotong/.test(message) && retry >= 2) {
          modelFailed = true;
          break;
        }
      }
    }
  }
  throw new Error(`AI gagal menghasilkan storyboard valid: ${lastError?.message ?? 'unknown error'}`);
}

export async function testAiConnection(userId) {
  const config = aiConfig(userId);
  if (!config.apiKey) throw new Error(config.provider === 'anthropic' ? 'Auth token kosong.' : 'API key kosong.');
  const startedAt = Date.now();
  if (config.provider === 'anthropic') {
    const result = await anthropicRequest(config, {
      messages: [{ role: 'user', content: 'Balas dengan kata: OK' }],
      maxTokens: 32,
      temperature: 0,
    });
    return {
      provider: config.provider,
      model: result.model,
      reply: result.reply.trim(),
      baseUrl: config.baseUrl,
      latencyMs: Date.now() - startedAt,
      usage: result.usage,
    };
  }
  const client = clientFor(config);
  const completion = await client.chat.completions.create({
    model: config.model,
    max_tokens: 16,
    messages: [{ role: 'user', content: 'Balas dengan kata: OK' }],
  });
  return {
    provider: config.provider,
    model: completion.model ?? config.model,
    reply: completion.choices?.[0]?.message?.content?.trim() ?? '',
    baseUrl: config.baseUrl,
    latencyMs: Date.now() - startedAt,
    usage: completion.usage ?? null,
  };
}

export async function listAiModels(userId) {
  const config = aiConfig(userId);
  if (!config.apiKey) throw new Error(config.provider === 'anthropic' ? 'Auth token kosong.' : 'API key kosong.');
  if (config.provider === 'anthropic') {
    const response = await fetch(anthropicEndpoint(config.baseUrl, '/models'), {
      headers: anthropicHeaders(config.apiKey),
      signal: AbortSignal.timeout(30_000),
    });
    const text = await response.text();
    let data = {};
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
    if (!response.ok && response.status === 404) {
      return {
        provider: config.provider,
        baseUrl: config.baseUrl,
        models: MODEL_CATALOG.anthropic,
        catalog: MODEL_CATALOG.anthropic,
        fallback: true,
        note: 'Gateway tidak menyediakan daftar model; memakai katalog Claude bawaan.',
      };
    }
    if (!response.ok) {
      const detail = typeof data?.error === 'string' ? data.error
        : data?.error?.message || text.slice(0, 180) || `HTTP ${response.status}`;
      throw new Error(`Anthropic ${response.status}: ${detail}`);
    }
    const remote = (data.data ?? []).map((item) => item.id).filter(Boolean);
    const models = [...new Set(remote)].sort((a, b) => a.localeCompare(b));
    return {
      provider: config.provider,
      baseUrl: config.baseUrl,
      models,
      remoteModels: models,
      catalog: [...new Set([...remote, ...MODEL_CATALOG.anthropic])].sort((a, b) => a.localeCompare(b)),
    };
  }
  const client = clientFor(config);
  const response = await client.models.list();
  const remote = (response.data ?? []).map((item) => item.id).filter(Boolean);
  // `models` = daftar yang benar-benar tersedia di gateway (dipakai fallback).
  // `catalog` = katalog bawaan (dipakai sebagai saran di UI saja). Jangan
  // dicampur: model katalog yang tidak ada di gateway akan membalas
  // "404 No active credentials for provider" dan menggagalkan storyboard.
  const models = [...new Set(remote)].sort((a, b) => a.localeCompare(b));
  return {
    provider: config.provider,
    baseUrl: config.baseUrl,
    models,
    remoteModels: models,
    catalog: [...new Set([...remote, ...MODEL_CATALOG.openai])].sort((a, b) => a.localeCompare(b)),
  };
}

export async function previewStoryboard({ topic, duration = 30, userId }) {
  const config = aiConfig(userId);
  if (!config.apiKey) throw new Error(config.provider === 'anthropic' ? 'Auth token belum diatur. Simpan di menu AI.' : 'API key belum diatur. Simpan API key di menu AI.');
  const startedAt = Date.now();
  const storyboard = sanitizeStoryboardLanguage(await requestStoryboard(config, buildPrompt({ mode: 'topic', topic, duration, preset: null })));
  return {
    storyboard,
    latencyMs: Date.now() - startedAt,
    model: config.model,
    provider: config.provider,
  };
}
