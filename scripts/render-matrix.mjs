/**
 * Verifikasi render menyeluruh: merender satu frame pendek untuk SETIAP
 * filter, latar, lingkungan, aktor, dan kamera baru. Gagal cepat bila ada
 * id yang tidak dikenal atau komponen yang error saat render.
 *
 * Pakai:  TMPDIR=/tmp REMOTION_BROWSER=<chrome> node scripts/render-matrix.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'workspace', 'matrix');
fs.mkdirSync(OUT, { recursive: true });

const FILTERS = [
  'none', 'cinematic', 'golden_hour', 'blue_hour', 'noir', 'vintage', 'pastel', 'neon', 'mono', 'desert_dusk',
  'arctic_frost', 'ember_fire', 'toxic_lab', 'vhs_tape', 'film_burn', 'anamorphic', 'moonlight', 'sepia_noir',
  'candy_pop', 'night_neon', 'ink_wash', 'matrix_terminal', 'sunbleach', 'dream_haze', 'moody_teal', 'silence_bw',
  'desert_storm', 'bioluminescence', 'vaporwave',
];
const SKIES = [
  'night_stars', 'maghrib_to_night', 'red_dawn', 'desert_dusk', 'wood_room', 'palace_hall', 'dark_forest',
  'arctic_tundra', 'volcano_rift', 'neon_city', 'underwater_deep', 'rain_street', 'temple_courtyard', 'cosmic_void',
  'library_amber',
];
const ENVIRONMENTS = [
  'bamboo_forest', 'desert_dunes', 'sea_walls_split', 'palace_silhouette', 'wood_window', 'mist_layer', 'god_rays',
  'glacier_crevasse', 'lava_rivers', 'neon_signs', 'coral_reef', 'puddle_reflections', 'torii_gates', 'nebula_clouds',
  'floating_candles',
];
const ACTORS = [
  'silhouette_prophet_staff', 'caravan', 'pharaoh_army', 'horror_shadow_tall', 'protagonist_flashlight',
  'child_sitting', 'mother_praying', 'hudhud_bird', 'throne', 'astronaut_suit', 'warrior_sword', 'diver_mask',
  'scribe_kitab', 'kite_boy', 'crow_perched', 'lantern_bearer', 'samurai_armor',
];
const ATMOSPHERES = ['none','rain','snow','embers','dust_motes','fireflies','fog','sparkles','leaves'];
const CAMERAS = [
  'slow_zoom_in', 'slow_zoom_out', 'pan_left', 'pan_right', 'pan_up', 'micro_shake', 'scare_shake',
  'flash_teleport', 'water_ripple', 'lamp_flicker', 'fade_to_black', 'dolly_in', 'dolly_out', 'crane_up',
  'crane_down', 'orbit_left', 'orbit_right', 'handheld', 'parallax_push', 'slow_push_rotate', 'zoom_punch',
  'drift_slow', 'vertical_pan', 'ken_burns', 'static_hold', 'pulse_zoom', 'roll_tilt', 'whip_pan',
];

const entryPoint = path.join(ROOT, 'remotion', 'src', 'index.tsx');
const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const only = process.argv[2] || 'all';

console.log('[matrix] bundling...');
const serveUrl = await bundle({ entryPoint });

const baseProps = (overrides) => ({
  storyboard: {
    title: 'Matrix',
    summary: 'Verifikasi',
    scenes: [
      {
        id: 1,
        narration: 'Verifikasi render untuk semua visual baru.',
        mood: 'tegang',
        background: overrides.background ?? 'night_stars',
        environment: overrides.environment ?? 'mist_layer',
        actors: overrides.actors ?? ['protagonist_flashlight'],
        camera: overrides.camera ?? 'slow_zoom_in',
        highlightKeywords: ['render'],
        duration: 1,
      },
    ],
  },
  brandPreset: {
    name: 'Saiful Studio',
    subtitleTemplate: 'MATRIX • {scene}',
    palette: { background: '#070b12', accent: '#e4572e', text: '#f5efe6', secondary: '#1a2433' },
    highlights: { categories: [] },
  },
  audioUrl: null, vttUrl: null, bgmUrl: null, bgmVolume: 0.15, fadeOut: 1,
  filter: overrides.filter ?? 'none',
  atmosphere: overrides.atmosphere ?? 'none',
  width: 360, height: 640, fps: 12,
});

async function renderOne(label, overrides) {
  const props = baseProps(overrides);
  const composition = await selectComposition({ serveUrl, id: 'StoryForge', inputProps: props, browserExecutable });
  const outputLocation = path.join(OUT, `${label}.mp4`);
  await renderMedia({
    composition, serveUrl, codec: 'h264', crf: 30, concurrency: 2,
    outputLocation, inputProps: props, browserExecutable,
    onBrowserLog: () => {},
  });
  const size = fs.statSync(outputLocation).size;
  if (size < 1000) throw new Error(`${label}: output terlalu kecil (${size} bytes)`);
  fs.rmSync(outputLocation);
  return size;
}

const jobs = [];
if (only === 'all' || only === 'filters') {
  for (const filter of FILTERS) jobs.push([`filter-${filter}`, { filter }]);
}
if (only === 'all' || only === 'skies') {
  for (const background of SKIES) jobs.push([`sky-${background}`, { background }]);
}
if (only === 'all' || only === 'environments') {
  for (const environment of ENVIRONMENTS) jobs.push([`env-${environment}`, { environment }]);
}
if (only === 'all' || only === 'actors') {
  for (const actor of ACTORS) jobs.push([`actor-${actor}`, { actors: [actor] }]);
}
if (only === 'all' || only === 'atmospheres') {
  for (const atmosphere of ATMOSPHERES) jobs.push([`atm-${atmosphere}`, { atmosphere }]);
}
if (only === 'all' || only === 'cameras') {
  for (const camera of CAMERAS) jobs.push([`cam-${camera}`, { camera }]);
}

console.log(`[matrix] ${jobs.length} kombinasi untuk diverifikasi`);
let done = 0;
const failures = [];
for (const [label, overrides] of jobs) {
  try {
    const size = await renderOne(label, overrides);
    done += 1;
    console.log(`[matrix] OK ${label} (${size}B) ${done}/${jobs.length}`);
  } catch (error) {
    failures.push([label, String(error?.message ?? error).split('\n')[0]]);
    console.log(`[matrix] FAIL ${label}: ${error?.message}`);
  }
}

console.log(`\n[matrix] selesai: ${done}/${jobs.length} sukses`);
if (failures.length) {
  console.log('[matrix] gagal:');
  for (const [label, message] of failures) console.log(`  - ${label}: ${message}`);
  process.exitCode = 1;
}
