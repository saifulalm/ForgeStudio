// Smoke test: bundle Remotion + render satu frame/pendek untuk memverifikasi pipeline.
import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'workspace', 'smoke');
fs.mkdirSync(OUT, { recursive: true });

const filter = process.argv[2] || 'none';
const background = process.argv[3] || 'night_stars';
const environment = process.argv[4] || 'mist_layer';
const camera = process.argv[5] || 'slow_zoom_in';

const entryPoint = path.join(ROOT, 'remotion', 'src', 'index.tsx');

console.log('[smoke] bundling...');
const serveUrl = await bundle({ entryPoint });
console.log('[smoke] bundled ->', serveUrl);

const props = {
  storyboard: {
    title: 'Smoke Test',
    summary: 'Verifikasi render',
    scenes: [
      {
        id: 1,
        narration: 'Uji coba render dengan filter dan visual baru.',
        mood: 'tegang',
        background,
        environment,
        actors: ['protagonist_flashlight'],
        camera,
        highlightKeywords: ['render'],
        duration: 1,
      },
    ],
  },
  brandPreset: {
    name: 'Saiful Studio',
    subtitleTemplate: 'SMOKE • {scene}',
    palette: { background: '#070b12', accent: '#e4572e', text: '#f5efe6', secondary: '#1a2433' },
    highlights: { categories: [] },
  },
  audioUrl: null,
  vttUrl: null,
  bgmUrl: null,
  bgmVolume: 0.15,
  fadeOut: 1,
  filter,
  width: 540,
  height: 960,
  fps: 30,
};

const browserExecutable = process.env.REMOTION_BROWSER || undefined;
const composition = await selectComposition({
  serveUrl,
  id: 'StoryForge',
  inputProps: props,
  browserExecutable,
});
console.log('[smoke] composition', composition.durationInFrames, 'frames');

const outputLocation = path.join(OUT, `smoke-${filter}.mp4`);
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  crf: 24,
  concurrency: 2,
  outputLocation,
  inputProps: props,
  browserExecutable,
  onProgress: ({ progress }) => {
    process.stdout.write(`\r[smoke] render ${Math.round(progress * 100)}%`);
  },
});
console.log('\n[smoke] done ->', outputLocation, fs.statSync(outputLocation).size, 'bytes');
