export const DURATION_MIN = 20;
export const DURATION_MAX = 180;

export const VIDEO_FILTERS = [
  'none',
  'cinematic',
  'golden_hour',
  'blue_hour',
  'noir',
  'vintage',
  'pastel',
  'neon',
  'mono',
  'desert_dusk',
  'arctic_frost',
  'ember_fire',
  'toxic_lab',
  'vhs_tape',
  'film_burn',
  'anamorphic',
  'moonlight',
  'sepia_noir',
  'candy_pop',
  'night_neon',
  'ink_wash',
  'matrix_terminal',
  'sunbleach',
  'dream_haze',
  'moody_teal',
  'silence_bw',
  'desert_storm',
  'bioluminescence',
  'vaporwave',
];

export function normalizeFilter(value) {
  const filter = String(value ?? '').trim();
  return VIDEO_FILTERS.includes(filter) ? filter : 'none';
}

export const SKIES = [
  'night_stars',
  'maghrib_to_night',
  'red_dawn',
  'desert_dusk',
  'wood_room',
  'palace_hall',
  'dark_forest',
  'arctic_tundra',
  'volcano_rift',
  'neon_city',
  'underwater_deep',
  'rain_street',
  'temple_courtyard',
  'cosmic_void',
  'library_amber',
];
export const ENVIRONMENTS = [
  'bamboo_forest',
  'desert_dunes',
  'sea_walls_split',
  'palace_silhouette',
  'wood_window',
  'mist_layer',
  'god_rays',
  'glacier_crevasse',
  'lava_rivers',
  'neon_signs',
  'coral_reef',
  'puddle_reflections',
  'torii_gates',
  'nebula_clouds',
  'floating_candles',
];
export const ACTORS = [
  'silhouette_prophet_staff',
  'caravan',
  'pharaoh_army',
  'horror_shadow_tall',
  'protagonist_flashlight',
  'child_sitting',
  'mother_praying',
  'hudhud_bird',
  'throne',
  'astronaut_suit',
  'warrior_sword',
  'diver_mask',
  'scribe_kitab',
  'kite_boy',
  'crow_perched',
  'lantern_bearer',
  'samurai_armor',
];
export const CAMERAS = [
  'slow_zoom_in',
  'slow_zoom_out',
  'pan_left',
  'pan_right',
  'pan_up',
  'micro_shake',
  'scare_shake',
  'flash_teleport',
  'water_ripple',
  'lamp_flicker',
  'fade_to_black',
  'dolly_in',
  'dolly_out',
  'crane_up',
  'crane_down',
  'orbit_left',
  'orbit_right',
  'handheld',
  'parallax_push',
  'slow_push_rotate',
  'zoom_punch',
  'drift_slow',
  'vertical_pan',
  'ken_burns',
  'static_hold',
  'pulse_zoom',
  'roll_tilt',
  'whip_pan',
];
export const MOODS = ['tenang', 'tegang', 'horor', 'haru', 'epik', 'mistis', 'heroik'];

export const ATMOSPHERES = [
  'none',
  'rain',
  'snow',
  'embers',
  'dust_motes',
  'fireflies',
  'fog',
  'sparkles',
  'leaves',
];

export function normalizeAtmosphere(value) {
  const atmosphere = String(value ?? '').trim();
  return ATMOSPHERES.includes(atmosphere) ? atmosphere : 'none';
}

const KEYWORD_VISUALS = [
  { match: /hutan|pepohonan|bambu|rimba/i, sky: 'dark_forest', environment: 'bamboo_forest' },
  { match: /gurun|padang pasir|dunes|pasir/i, sky: 'desert_dusk', environment: 'desert_dunes' },
  { match: /laut|ombak|pantai|berlayar|bahtera/i, sky: 'maghrib_to_night', environment: 'sea_walls_split' },
  { match: /istana|kerajaan|singgasana|raja|throne/i, sky: 'palace_hall', environment: 'palace_silhouette' },
  { match: /rumah|kamar|pintu|jendela|lampu|kayu/i, sky: 'wood_room', environment: 'wood_window' },
  { match: /malam|bintang|gelap|bulan/i, sky: 'night_stars', environment: 'mist_layer' },
  { match: /fajar|subuh|senja|maghrib|cahaya/i, sky: 'red_dawn', environment: 'god_rays' },
  { match: /kuda|unta|kafilah|pedagang|caravan/i, sky: 'desert_dusk', environment: 'desert_dunes' },
  { match: /tentara|pasukan|pharaoh|firaun|perang/i, sky: 'red_dawn', environment: 'desert_dunes' },
  { match: /suhu|es|dingin|gletser|arktik|arctic/i, sky: 'arctic_tundra', environment: 'glacier_crevasse' },
  { match: /gunung api|letusan|volkano|erupsi|panas/i, sky: 'volcano_rift', environment: 'lava_rivers' },
  { match: /kota|gedung|neon|cyberpunk|malam kota/i, sky: 'neon_city', environment: 'neon_signs' },
  { match: /laut dalam|karang|ikan|samudra|diving/i, sky: 'underwater_deep', environment: 'coral_reef' },
  { match: /hujan|basah|aspal|trotoar|jalan/i, sky: 'rain_street', environment: 'puddle_reflections' },
  { match: /kuil|temple|masjid|pagoda/i, sky: 'temple_courtyard', environment: 'torii_gates' },
  { match: /langit|cosmos|planet|nebula|luar angkasa/i, sky: 'cosmic_void', environment: 'nebula_clouds' },
  { match: /perpustakaan|buku|kitab|pustaka/i, sky: 'library_amber', environment: 'floating_candles' },
];

const ACTOR_RULES = [
  { words: ['tongkat', 'staf', 'nabi', 'rasul'], actor: 'silhouette_prophet_staff' },
  { words: ['kafilah', 'unta', 'dagang', 'pedagang'], actor: 'caravan' },
  { words: ['firaun', 'pasukan', 'tentara', 'perang'], actor: 'pharaoh_army' },
  { words: ['bayangan', 'hantu', 'makhluk', 'siluet'], actor: 'horror_shadow_tall' },
  { words: ['senter', 'menjelajah', 'mencari'], actor: 'protagonist_flashlight' },
  { words: ['anak', 'bocah', 'kecil'], actor: 'child_sitting' },
  { words: ['ibu', 'doa', 'berdoa', 'sholat'], actor: 'mother_praying' },
  { words: ['burung', 'hudhud', 'terbang'], actor: 'hudhud_bird' },
  { words: ['singgasana', 'tahta', 'raja'], actor: 'throne' },
  { words: ['astronot', 'ruang angkasa', 'helm', 'satelit'], actor: 'astronaut_suit' },
  { words: ['pedang', 'prajurit', 'pahlawan', 'kombat'], actor: 'warrior_sword' },
  { words: ['penyelam', 'selam', 'karang'], actor: 'diver_mask' },
  { words: ['pandai', 'kitab', 'tulis', 'scribe'], actor: 'scribe_kitab' },
  { words: ['layang', 'kite', 'layangan'], actor: 'kite_boy' },
  { words: ['gagak', 'burung hitam', 'elang'], actor: 'crow_perched' },
  { words: ['lentera', 'obor', 'senter', 'sulam'], actor: 'lantern_bearer' },
  { words: ['samurai', 'katana', 'shogun'], actor: 'samurai_armor' },
];

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasWord(text, word) {
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(word)}([^a-z0-9]|$)`, 'i');
  return pattern.test(text);
}

function cleanText(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trim();
}

const NON_LATIN = /[\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0900-\u097f\u0e00-\u0e7f\u1100-\u11ff\u2e80-\u2fdf\u3000-\u303f\u3040-\u30ff\u3130-\u318f\u3400-\u4dbf\u4e00-\u9fff\ua960-\ua97f\uac00-\ud7af\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef]/;
const NON_LATIN_GLOBAL = new RegExp(NON_LATIN.source, 'g');

const INDONESIAN_MARKERS = new Set([
  'yang', 'dan', 'di', 'ke', 'dari', 'itu', 'ini', 'dengan', 'untuk', 'pada', 'dalam',
  'tidak', 'sebuah', 'seorang', 'adalah', 'akan', 'juga', 'karena', 'sambil', 'lalu',
  'namun', 'tetapi', 'tapi', 'sang', 'para', 'dia', 'ia', 'mereka', 'kami', 'kita',
  'aku', 'saya', 'kamu', 'engkau', 'oleh', 'atas', 'bawah', 'setelah', 'sebelum',
  'masih', 'sudah', 'telah', 'begitu', 'hanya', 'lebih', 'paling', 'saat', 'ketika',
  'menuju', 'terus', 'pun', 'bagi', 'seperti', 'antara', 'tanpa', 'kepada', 'terhadap',
]);

const FOREIGN_MARKERS = new Set([
  'the', 'and', 'was', 'were', 'with', 'from', 'his', 'her', 'they', 'them', 'this',
  'that', 'into', 'onto', 'over', 'under', 'dormir', 'sleep', 'walked', 'walking',
]);

// Kata label yang menandai fragmen penomoran, bukan narasi:
// "Scene 2", "Bagian 3", "Shot 1" dan sejenisnya.
const LABEL_WORDS = new Set([
  'scene', 'scenes', 'adegan', 'bagian', 'shot', 'frame', 'part', 'panel',
  'clip', 'video', 'gambar', 'no', 'nomor', 'opening', 'ending',
]);

// Kata keadaan/aksi yang sah berdiri sendiri sebagai narasi pendek:
// "Diam", "Gelap", "Sunyi", "Tersenyum" dan sejenisnya.
const SHORT_PHRASE_ALLOW = new Set([
  'diam', 'sunyi', 'gelap', 'terang', 'bisu', 'hening', 'senyum', 'tertawa',
  'tersenyum', 'terhenti', 'berhenti', 'terbelah', 'terjatuh', 'bangkit',
  'terangkat', 'membuka', 'menutup', 'berbisik', 'berseru', 'mendengar',
  'melihat', 'merasakan', 'datang', 'pergi', 'berdiri', 'berlari', 'jatuh',
  'melongo', 'redup', 'pekat', 'jernih', 'terbuka', 'tertutup', 'bergetar',
  'membeku',
]);

// Kata ganti/pronomina yang berdiri sendiri tidak membentuk adegan:
// "Dia.", "Ini.", "Itu." tidak bisa berdiri sebagai narasi utuh.
const SUBJECT_ONLY = new Set([
  'dia', 'ia', 'ini', 'itu', 'kami', 'kita', 'saya', 'aku', 'mereka',
  'anda', 'kamu', 'engkau', 'kalian', 'seorang', 'seseorang',
]);

function tokenize(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúàèìòùâêîôûãõçñü\s'-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

const DANGLING_TOKENS = new Set(['me', 'mem', 'men', 'meng', 'di', 'ke', 'ber', 'ter', 'pe', 'pen', 'peng', 'per', 'se']);

function isGarbageSentence(tokens) {
  if (tokens.length === 0) return true;
  // Label penomoran ("Scene 2", "Bagian 3") bukan narasi. Dicek lebih dulu
  // karena "Scene 2" juga mengandung kata yang stressful dalam daftar marker.
  if (tokens.some((token) => LABEL_WORDS.has(token))) return true;
  // Kata ganti yang berdiri sendiri ("Dia.") bukan adegan, walau "dia"
  // ada di daftar marker Indonesia.
  if (tokens.length === 1 && SUBJECT_ONLY.has(tokens[0])) return true;
  if (tokens.some((token) => INDONESIAN_MARKERS.has(token))) return false;
  const foreign = tokens.filter((token) => FOREIGN_MARKERS.has(token)).length;
  if (foreign >= 2) return true;
  if (foreign >= 1 && tokens.length < 4) return true;
  // Kalimat pendek 1-2 token umumnya bukan narasi ("Scene 3", "Gelap.").
  // Tapi frasa Indonesia yang sah tetap dipertahankan, mis. "Pintu terbuka."
  // yang hanya 2 token tapi jelas berupa kalimat.
  if (tokens.length <= 2) return !isShortNarrationPhrase(tokens);
  return false;
}

// Frasa 1-2 token yang tetap bermakna sebagai narasi:
// "Diam", "Gelap", "Pintu terbuka", "Dia tersenyum".
function isShortNarrationPhrase(tokens) {
  if (tokens.length === 1) {
    if (SUBJECT_ONLY.has(tokens[0])) return false;
    return SHORT_PHRASE_ALLOW.has(tokens[0]);
  }
  const [first, second] = tokens;
  // "Pintu terbuka" / "Sunyi malam" -> kata kedua adalah keadaan/aksi.
  if (SHORT_PHRASE_ALLOW.has(second)) return true;
  // "Dia tersenyum" -> kata pertama subjek, kata kedua keadaan/aksi.
  if (SHORT_PHRASE_ALLOW.has(first)) return true;
  // Kata kerja pasif/umum yang diakhiri -nya, mis. "terbuka", "terbelah".
  return /(?:nya|lah|kah)$/.test(second);
}

function tidySentence(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\(\s*(?:fix|fixes|fixed|ok|okay|note|todo|revisi|edit)\s*\)/gi, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\1+/g, '$1')
    .replace(/\.{3,}/g, '…')
    .replace(/\.{2,}/g, '.')
    .replace(/\s*…\s*/g, '…')
    .replace(/^[\s,;:!?….\-–—]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function trimDanglingTail(sentence) {
  if (/[.!?…]$/.test(sentence)) return sentence;
  const tokens = sentence.split(/\s+/);
  while (tokens.length > 1 && DANGLING_TOKENS.has(tokens[tokens.length - 1].toLowerCase())) tokens.pop();
  return tokens.join(' ').replace(/[,;:]$/, '');
}

export function hasForeignScript(value) {
  return NON_LATIN.test(String(value ?? ''));
}

export function stripForeignScript(value) {
  return String(value ?? '').normalize('NFKC').replace(NON_LATIN_GLOBAL, ' ').replace(/\s{2,}/g, ' ').trim();
}

const GLUED_SCRIPT = /[A-Za-z][\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]|[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef][A-Za-z]/;

export function cleanNarrationText(value, { requireIndonesian = true } = {}) {
  const source = String(value ?? '').normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '');
  if (!source.trim()) return '';

  const segmented = source
    .replace(/[（(]\s*(?:fix|fixes|fixed|ok|okay|note|todo|revisi|edit)\s*[)）]/gi, '. ')
    .replace(/[。！？；]/g, '. ')
    .replace(/[、，]/g, ', ')
    .replace(/\r\n|\r/g, '\n');
  const sentences = segmented
    .split(/(?<=[.!?…])\s+|\n+/)
    .map(tidySentence)
    .filter(Boolean);

  const kept = [];
  for (const sentence of sentences) {
    if (GLUED_SCRIPT.test(sentence)) continue;
    const stripped = hasForeignScript(sentence) ? tidySentence(stripForeignScript(sentence)) : sentence;
    if (!stripped) continue;
    if (requireIndonesian && isGarbageSentence(tokenize(stripped))) continue;
    kept.push(trimDanglingTail(stripped));
  }

  const text = kept.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  const punctuated = /[.!?…]$/.test(text) ? text : `${text}.`;
  return punctuated.replace(/\.{2,}/g, '.').replace(/\s+([,.;:!?])/g, '$1');
}

export function splitScript(script, targetDuration = 60) {
  const text = cleanText(script);
  if (!text) throw new Error('Naskah masih kosong.');

  let blocks;
  const marker = /^#\s*SCENE\s*\d+\s*$/gim;
  if (marker.test(text)) {
    blocks = text.split(/^#\s*SCENE\s*\d+\s*$/gim)
      .map((part) => part.trim())
      .filter(Boolean);
  } else {
    const paragraphs = text.split(/\n\s*\n+/).map((part) => part.trim()).filter(Boolean);
    if (paragraphs.length >= 3) {
      blocks = paragraphs;
    } else {
      const sentences = text.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
      const groups = Math.min(7, Math.max(3, Math.round(targetDuration / 15)));
      const perGroup = Math.max(1, Math.ceil(sentences.length / groups));
      blocks = [];
      for (let index = 0; index < sentences.length; index += perGroup) {
        blocks.push(sentences.slice(index, index + perGroup).join(' '));
      }
    }
  }

  if (blocks.length === 0) throw new Error('Naskah tidak berisi teks yang bisa dipetakan.');
  return blocks;
}

function visualFor(text, index, preset) {
  const rule = KEYWORD_VISUALS.find((item) => item.match.test(text));
  const palette = preset?.palette ?? {};
  const dark = /gelap|horor|hantu|malam/i.test(text) || /horor/i.test(preset?.name ?? '');
  return {
    sky: rule?.sky ?? SKIES[index % SKIES.length],
    environment: rule?.environment ?? (dark ? 'mist_layer' : ENVIRONMENTS[index % ENVIRONMENTS.length]),
    actors: actorsFor(text, index),
    camera: CAMERAS[index % CAMERAS.length],
    palette: palette.background ?? null,
  };
}

function actorsFor(text, index) {
  const found = ACTOR_RULES.filter((rule) => rule.words.some((word) => hasWord(text, word))).map((rule) => rule.actor);
  if (found.length > 0) return [...new Set(found)].slice(0, 3);
  return [ACTORS[index % ACTORS.length]];
}

function keywordHits(text, preset) {
  const categories = preset?.highlights?.categories ?? [];
  const hits = [];
  for (const category of categories) {
    for (const word of category.words ?? []) {
      if (word && hasWord(text, word)) hits.push(String(word));
    }
  }
  return [...new Set(hits)].slice(0, 6);
}

function distributeDurations(scenes, targetDuration) {
  const weights = scenes.map((scene) => Math.max(6, scene.narration.length));
  const total = weights.reduce((sum, value) => sum + value, 0) || 1;
  let assigned = 0;
  scenes.forEach((scene, index) => {
    const exact = index === scenes.length - 1
      ? targetDuration - assigned
      : Math.max(2, Math.round((weights[index] / total) * targetDuration));
    scene.duration = Number(exact.toFixed(2));
    assigned += scene.duration;
  });
  return scenes;
}

export function normalizeStoryboard(input, { preset, targetDuration = 60, lockedNarrations = null } = {}) {
  const rawScenes = Array.isArray(input?.scenes) ? input.scenes : [];
  if (rawScenes.length === 0) throw new Error('Storyboard tidak memuat scene apa pun.');

  const scenes = rawScenes.map((raw, index) => {
    const narration = lockedNarrations
      ? cleanNarrationText(lockedNarrations[index], { requireIndonesian: false })
      : cleanNarrationText(raw.narration ?? raw.text ?? '');
    if (!narration) throw new Error(`Scene ${index + 1} tidak memiliki narasi.`);
    const hint = `${narration} ${raw.mood ?? ''} ${raw.background ?? ''}`;
    const fallback = visualFor(hint, index, preset);
    const palette = preset?.palette ?? {};
    return {
      id: index + 1,
      narration,
      mood: MOODS.includes(raw.mood) ? raw.mood : (index % 2 === 0 ? 'tenang' : 'tegang'),
      background: SKIES.includes(raw.background) ? raw.background : fallback.sky,
      environment: ENVIRONMENTS.includes(raw.environment) ? raw.environment : fallback.environment,
      actors: Array.isArray(raw.actors)
        ? raw.actors.filter((actor) => ACTORS.includes(actor)).slice(0, 4)
        : fallback.actors,
      camera: CAMERAS.includes(raw.camera) ? raw.camera : fallback.camera,
      palette: raw.palette ?? palette,
      highlightKeywords: Array.isArray(raw.highlightKeywords)
        ? raw.highlightKeywords.map((word) => tidySentence(stripForeignScript(word))).filter(Boolean).slice(0, 8)
        : keywordHits(narration, preset),
      duration: Number.isFinite(Number(raw.duration)) && Number(raw.duration) > 0
        ? Number(raw.duration)
        : null,
    };
  });

  if (scenes.every((scene) => scene.duration)) {
    const sum = scenes.reduce((total, scene) => total + scene.duration, 0);
    if (sum > 0) {
      const scale = targetDuration / sum;
      scenes.forEach((scene) => { scene.duration = Number((scene.duration * scale).toFixed(2)); });
    }
  } else {
    distributeDurations(scenes, targetDuration);
  }

  return {
    title: tidySentence(stripForeignScript(cleanText(input?.title))),
    summary: cleanNarrationText(cleanText(input?.summary)),
    scenes,
    generatedAt: new Date().toISOString(),
  };
}

export function heuristicStoryboard({ script, preset, duration }) {
  const narrations = splitScript(script, duration);
  const rawScenes = narrations.map((narration, index) => ({
    narration,
    ...visualFor(narration, index, preset),
    highlightKeywords: keywordHits(narration, preset),
  }));
  return normalizeStoryboard(
    { title: '', summary: 'Dipetakan otomatis dari naskah (tanpa AI).', scenes: rawScenes },
    { preset, targetDuration: duration, lockedNarrations: narrations },
  );
}
