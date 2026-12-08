import type { BrandPalette, BrandPreset, Scene, SubtitleWord } from '../types';

export const DEFAULT_PALETTE: Required<BrandPalette> = {
  background: '#070b12',
  accent: '#e4572e',
  text: '#f5efe6',
  secondary: '#1a2433',
};

export function paletteOf(preset?: BrandPreset | null): Required<BrandPalette> {
  return { ...DEFAULT_PALETTE, ...(preset?.palette ?? {}) };
}

function toSeconds(time: string): number {
  const parts = time.trim().split(':');
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2]);
  }
  if (parts.length === 2) return Number(parts[0]) * 60 + Number(parts[1]);
  return Number(parts[0]) || 0;
}

export function parseVtt(vtt: string): SubtitleWord[] {
  if (!vtt) return [];
  const words: SubtitleWord[] = [];
  const blocks = vtt.replace(/\r\n/g, '\n').split(/\n\n+/);
  for (const block of blocks) {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    const timingIndex = lines.findIndex((line) => line.includes('-->'));
    if (timingIndex === -1) continue;
    // Trim each side before splitting, otherwise the end timestamp keeps a leading space.
    const [rawStart, rawEnd] = lines[timingIndex].split('-->');
    if (!rawStart || !rawEnd) continue;
    const start = toSeconds(rawStart);
    const end = toSeconds(rawEnd);
    const text = lines.slice(timingIndex + 1).join(' ').trim();
    if (!text) continue;
    words.push({ text, start, end: Math.max(end, start + 0.05) });
  }
  return words;
}

export function wordsFromScenes(scenes: Scene[]): SubtitleWord[] {
  const words: SubtitleWord[] = [];
  let cursor = 0;
  for (const scene of scenes) {
    const tokens = String(scene.narration ?? '').split(/\s+/).filter(Boolean);
    const duration = Number(scene.duration) || 3;
    const totalChars = tokens.reduce((sum, token) => sum + token.length, 0) || 1;
    let offset = 0;
    for (const token of tokens) {
      const span = (token.length / totalChars) * duration;
      words.push({ text: token, start: cursor + offset, end: cursor + offset + span });
      offset += span;
    }
    cursor += duration;
  }
  return words;
}

export interface SubtitleLine {
  words: SubtitleWord[];
  start: number;
  end: number;
}

export function groupLines(words: SubtitleWord[], maxWords = 5, maxChars = 34): SubtitleLine[] {
  const lines: SubtitleLine[] = [];
  let current: SubtitleWord[] = [];
  let chars = 0;
  const flush = () => {
    if (current.length === 0) return;
    lines.push({ words: current, start: current[0].start, end: current[current.length - 1].end });
    current = [];
    chars = 0;
  };
  for (const word of words) {
    if (current.length >= maxWords || chars + word.text.length > maxChars) flush();
    current.push(word);
    chars += word.text.length + 1;
  }
  flush();
  return lines;
}

export function categoryColor(word: string, scene: Scene | null, preset?: BrandPreset | null): string | null {
  const categories = preset?.highlights?.categories ?? [];
  if (categories.length === 0) return null;
  const clean = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!clean) return null;
  const sceneKeywords = (scene?.highlightKeywords ?? []).map((item) => String(item).toLowerCase().replace(/[^a-z0-9]/g, ''));
  for (const category of categories) {
    for (const entry of category.words ?? []) {
      const key = String(entry).toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key) continue;
      if (clean === key || (key.length > 4 && clean.startsWith(key.slice(0, 5))) || sceneKeywords.includes(key)) {
        return category.color;
      }
    }
  }
  return null;
}

export function sceneAtFrame(scenes: Scene[], frame: number, fps: number) {
  let startFrame = 0;
  for (let index = 0; index < scenes.length; index += 1) {
    const length = Math.max(1, Math.round((Number(scenes[index].duration) || 3) * fps));
    if (frame < startFrame + length) {
      return { index, scene: scenes[index], from: startFrame, length, localFrame: frame - startFrame };
    }
    startFrame += length;
  }
  return null;
}
