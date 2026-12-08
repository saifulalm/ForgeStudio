export const SKIES = ['night_stars', 'maghrib_to_night', 'red_dawn', 'desert_dusk', 'wood_room', 'palace_hall', 'dark_forest'];
export const ENVIRONMENTS = ['bamboo_forest', 'desert_dunes', 'sea_walls_split', 'palace_silhouette', 'wood_window', 'mist_layer', 'god_rays'];
export const ACTORS = ['silhouette_prophet_staff', 'caravan', 'pharaoh_army', 'horror_shadow_tall', 'protagonist_flashlight', 'child_sitting', 'mother_praying', 'hudhud_bird', 'throne'];
export const CAMERAS = ['slow_zoom_in', 'slow_zoom_out', 'pan_left', 'pan_right', 'pan_up', 'micro_shake', 'scare_shake', 'flash_teleport', 'water_ripple', 'lamp_flicker', 'fade_to_black'];
export const MOODS = ['tenang', 'tegang', 'horor', 'haru', 'epik', 'mistis', 'heroik'];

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
      ? lockedNarrations[index]
      : cleanText(raw.narration ?? raw.text ?? '');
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
        ? raw.highlightKeywords.map(String).slice(0, 8)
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
    title: cleanText(input?.title) || '',
    summary: cleanText(input?.summary) || '',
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
