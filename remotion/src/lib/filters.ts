export interface VideoFilter {
  id: string;
  label: string;
  css: string;
  wash?: string;
  washOpacity?: number;
  washBlend?: 'normal' | 'overlay' | 'soft-light' | 'screen' | 'multiply' | 'color';
  vignette?: number;
  grain?: number;
  /** Optik sinusoidal tipis, gaya monitor lama / CCTV. */
  scanlines?: number;
  /** Bocor cahaya dari sisi frame, seperti light leak optik. */
  lightLeak?: { background: string; opacity?: number; blend?: 'screen' | 'soft-light' | 'overlay' };
  /** Letterbox 2.39:1 — nilai adalah fraksi tinggi tiap bar atas/bawah. */
  letterbox?: number;
  /** Glitch digital: baris gambar bergeser dan berkedip. */
  glitch?: number;
  /** Debu/kotor optik yang mengambang. */
  dust?: number;
  /** Bloom lembut di area terang. */
  bloom?: number;
  /** Preset sinematik yang memadukan beberapa efek. */
  cinematic?: boolean;
}

export const VIDEO_FILTERS: VideoFilter[] = [
  {
    id: 'none',
    label: 'Tanpa filter',
    css: 'none',
  },
  {
    id: 'cinematic',
    label: 'Cinematic Teal & Orange',
    css: 'contrast(1.12) saturate(1.18) brightness(1.02)',
    wash: 'linear-gradient(180deg, rgba(255,138,76,0.24) 0%, rgba(20,42,58,0.05) 45%, rgba(18,64,92,0.34) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.45,
    grain: 0.08,
  },
  {
    id: 'golden_hour',
    label: 'Golden Hour',
    css: 'sepia(0.18) saturate(1.24) brightness(1.06) contrast(1.04)',
    wash: 'linear-gradient(200deg, rgba(255,183,94,0.3) 0%, rgba(255,226,177,0.12) 55%, rgba(120,62,24,0.18) 100%)',
    washOpacity: 0.85,
    washBlend: 'soft-light',
    vignette: 0.3,
    grain: 0.05,
  },
  {
    id: 'blue_hour',
    label: 'Blue Hour',
    css: 'hue-rotate(-8deg) saturate(0.94) brightness(0.97) contrast(1.06)',
    wash: 'linear-gradient(180deg, rgba(58,102,168,0.24) 0%, rgba(26,42,74,0.1) 50%, rgba(10,18,38,0.34) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.42,
    grain: 0.06,
  },
  {
    id: 'noir',
    label: 'Film Noir',
    css: 'grayscale(1) contrast(1.38) brightness(0.94)',
    wash: 'linear-gradient(180deg, rgba(10,10,12,0.28) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.4) 100%)',
    washOpacity: 0.9,
    washBlend: 'multiply',
    vignette: 0.78,
    grain: 0.16,
  },
  {
    id: 'vintage',
    label: 'Vintage Super 8',
    css: 'sepia(0.42) saturate(0.86) contrast(1.08) brightness(1.02)',
    wash: 'linear-gradient(160deg, rgba(214,166,96,0.26) 0%, rgba(120,74,36,0.16) 60%, rgba(52,30,16,0.3) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.6,
    grain: 0.32,
  },
  {
    id: 'pastel',
    label: 'Dreamy Pastel',
    css: 'saturate(0.82) brightness(1.09) contrast(0.9)',
    wash: 'linear-gradient(180deg, rgba(255,214,232,0.24) 0%, rgba(214,232,255,0.18) 55%, rgba(255,244,214,0.16) 100%)',
    washOpacity: 0.85,
    washBlend: 'screen',
    vignette: 0.18,
    grain: 0.04,
  },
  {
    id: 'neon',
    label: 'Cyberpunk Neon',
    css: 'contrast(1.22) saturate(1.55) hue-rotate(-12deg) brightness(0.98)',
    wash: 'linear-gradient(135deg, rgba(255,0,128,0.28) 0%, rgba(0,0,0,0) 45%, rgba(0,229,255,0.3) 100%)',
    washOpacity: 0.9,
    washBlend: 'screen',
    vignette: 0.5,
    grain: 0.1,
  },
  {
    id: 'mono',
    label: 'High-Key Mono',
    css: 'grayscale(0.92) brightness(1.07) contrast(1.12)',
    wash: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.22) 100%)',
    washOpacity: 0.7,
    washBlend: 'soft-light',
    vignette: 0.2,
    grain: 0.05,
  },
  {
    id: 'desert_dusk',
    label: 'Desert Dusk',
    css: 'sepia(0.22) saturate(1.14) hue-rotate(-10deg) contrast(1.05)',
    wash: 'linear-gradient(180deg, rgba(255,146,86,0.26) 0%, rgba(120,64,120,0.16) 55%, rgba(30,26,64,0.34) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.48,
    grain: 0.12,
  },

  /* ── Koleksi baru ───────────────────────────────────────────── */
  {
    id: 'arctic_frost',
    label: 'Arctic Frost',
    css: 'saturate(0.72) brightness(1.12) contrast(1.1) hue-rotate(-8deg)',
    wash: 'linear-gradient(180deg, rgba(190,230,255,0.3) 0%, rgba(96,150,200,0.14) 48%, rgba(22,44,74,0.38) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.34,
    grain: 0.06,
    bloom: 0.16,
  },
  {
    id: 'ember_fire',
    label: 'Ember Fire',
    css: 'sepia(0.16) saturate(1.42) brightness(0.98) contrast(1.14)',
    wash: 'radial-gradient(circle at 50% 78%, rgba(255,120,32,0.42) 0%, rgba(120,32,8,0.2) 38%, rgba(0,0,0,0.5) 100%)',
    washOpacity: 0.92,
    washBlend: 'screen',
    vignette: 0.52,
    grain: 0.09,
    lightLeak: {
      background: 'radial-gradient(circle at 8% 96%, rgba(255,140,40,0.5) 0%, rgba(255,140,40,0) 55%)',
      opacity: 0.5,
      blend: 'screen',
    },
  },
  {
    id: 'toxic_lab',
    label: 'Toxic Lab',
    css: 'saturate(1.32) hue-rotate(38deg) contrast(1.16) brightness(0.98)',
    wash: 'linear-gradient(150deg, rgba(140,255,90,0.24) 0%, rgba(0,80,40,0.12) 50%, rgba(4,18,10,0.42) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.44,
    grain: 0.08,
    scanlines: 0.06,
  },
  {
    id: 'vhs_tape',
    label: 'VHS Tape',
    css: 'saturate(1.12) contrast(1.08) brightness(0.99)',
    wash: 'linear-gradient(180deg, rgba(120,180,255,0.16) 0%, rgba(255,120,200,0.12) 100%)',
    washOpacity: 0.8,
    washBlend: 'screen',
    vignette: 0.36,
    grain: 0.14,
    scanlines: 0.24,
    glitch: 0.55,
    dust: 0.05,
  },
  {
    id: 'film_burn',
    label: 'Film Burn',
    css: 'sepia(0.26) saturate(1.28) brightness(1.04) contrast(1.06)',
    wash: 'linear-gradient(115deg, rgba(255,96,32,0.34) 0%, rgba(255,206,120,0.16) 38%, rgba(0,0,0,0) 72%)',
    washOpacity: 0.92,
    washBlend: 'screen',
    vignette: 0.4,
    grain: 0.12,
    lightLeak: {
      background: 'radial-gradient(circle at 88% 18%, rgba(255,170,60,0.55) 0%, rgba(255,80,20,0.16) 38%, rgba(255,80,20,0) 70%)',
      opacity: 0.6,
      blend: 'screen',
    },
    dust: 0.07,
  },
  {
    id: 'anamorphic',
    label: 'Anamorphic 2.39',
    css: 'saturate(1.16) contrast(1.12) brightness(1.02)',
    wash: 'linear-gradient(180deg, rgba(40,90,160,0.18) 0%, rgba(0,0,0,0) 45%, rgba(120,40,180,0.16) 100%)',
    washOpacity: 0.85,
    washBlend: 'soft-light',
    vignette: 0.3,
    grain: 0.05,
    letterbox: 0.075,
    bloom: 0.2,
    lightLeak: {
      background: 'linear-gradient(90deg, rgba(80,180,255,0) 62%, rgba(80,180,255,0.24) 78%, rgba(120,220,255,0.42) 88%, rgba(80,180,255,0) 100%)',
      opacity: 0.42,
      blend: 'screen',
    },
  },
  {
    id: 'moonlight',
    label: 'Moonlight Silver',
    css: 'grayscale(0.42) saturate(0.86) brightness(1.04) contrast(1.14) hue-rotate(-12deg)',
    wash: 'linear-gradient(180deg, rgba(150,190,255,0.26) 0%, rgba(30,48,86,0.12) 50%, rgba(6,12,26,0.44) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.48,
    grain: 0.07,
    bloom: 0.22,
  },
  {
    id: 'sepia_noir',
    label: 'Sepia Noir',
    css: 'sepia(0.72) grayscale(0.5) contrast(1.42) brightness(0.92)',
    wash: 'linear-gradient(180deg, rgba(214,176,120,0.2) 0%, rgba(0,0,0,0) 42%, rgba(0,0,0,0.46) 100%)',
    washOpacity: 0.9,
    washBlend: 'multiply',
    vignette: 0.72,
    grain: 0.18,
    dust: 0.05,
  },
  {
    id: 'candy_pop',
    label: 'Candy Pop',
    css: 'saturate(1.38) brightness(1.08) contrast(0.94)',
    wash: 'linear-gradient(140deg, rgba(255,140,200,0.26) 0%, rgba(140,220,255,0.2) 50%, rgba(255,240,150,0.22) 100%)',
    washOpacity: 0.85,
    washBlend: 'screen',
    vignette: 0.14,
    grain: 0.03,
    bloom: 0.18,
  },
  {
    id: 'night_neon',
    label: 'Night Neon',
    css: 'contrast(1.28) saturate(1.62) brightness(0.86) hue-rotate(-18deg)',
    wash: 'linear-gradient(120deg, rgba(0,255,214,0.24) 0%, rgba(0,0,0,0.1) 45%, rgba(255,0,150,0.3) 100%)',
    washOpacity: 0.92,
    washBlend: 'screen',
    vignette: 0.58,
    grain: 0.11,
    bloom: 0.3,
  },
  {
    id: 'ink_wash',
    label: 'Ink Wash',
    css: 'grayscale(0.86) contrast(1.32) brightness(1.1)',
    wash: 'linear-gradient(180deg, rgba(244,238,226,0.24) 0%, rgba(210,200,184,0.1) 60%, rgba(40,36,30,0.24) 100%)',
    washOpacity: 0.9,
    washBlend: 'soft-light',
    vignette: 0.22,
    grain: 0.09,
    dust: 0.06,
  },
  {
    id: 'matrix_terminal',
    label: 'Matrix Terminal',
    css: 'grayscale(0.72) saturate(1.5) hue-rotate(72deg) contrast(1.22) brightness(0.94)',
    wash: 'radial-gradient(circle at 50% 40%, rgba(0,255,120,0.22) 0%, rgba(0,40,20,0.2) 55%, rgba(0,0,0,0.55) 100%)',
    washOpacity: 0.92,
    washBlend: 'screen',
    vignette: 0.6,
    grain: 0.12,
    scanlines: 0.18,
    glitch: 0.3,
  },
  {
    id: 'sunbleach',
    label: 'Sun Bleach',
    css: 'sepia(0.24) saturate(0.72) contrast(0.94) brightness(1.14)',
    wash: 'linear-gradient(180deg, rgba(255,240,200,0.3) 0%, rgba(255,210,150,0.14) 55%, rgba(160,120,80,0.16) 100%)',
    washOpacity: 0.88,
    washBlend: 'soft-light',
    vignette: 0.12,
    grain: 0.1,
    dust: 0.08,
  },
  {
    id: 'dream_haze',
    label: 'Dream Haze',
    css: 'saturate(0.9) brightness(1.14) contrast(0.86) blur(0.4px)',
    wash: 'radial-gradient(ellipse at 50% 42%, rgba(255,235,250,0.28) 0%, rgba(190,215,255,0.14) 50%, rgba(40,40,70,0.26) 100%)',
    washOpacity: 0.9,
    washBlend: 'screen',
    vignette: 0.16,
    grain: 0.05,
    bloom: 0.34,
  },
  {
    id: 'moody_teal',
    label: 'Moody Teal Blockbuster',
    css: 'contrast(1.18) saturate(1.12) brightness(0.97) hue-rotate(-6deg)',
    wash: 'linear-gradient(180deg, rgba(18,92,110,0.3) 0%, rgba(0,0,0,0.04) 42%, rgba(232,110,58,0.24) 100%)',
    washOpacity: 0.92,
    washBlend: 'soft-light',
    vignette: 0.5,
    grain: 0.08,
    letterbox: 0.05,
    bloom: 0.16,
  },
  {
    id: 'silence_bw',
    label: 'Silent Monochrome',
    css: 'grayscale(1) contrast(1.18) brightness(1.04)',
    wash: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.3) 100%)',
    washOpacity: 0.7,
    washBlend: 'soft-light',
    vignette: 0.3,
    grain: 0.13,
    dust: 0.05,
  },
  {
    id: 'desert_storm',
    label: 'Desert Storm',
    css: 'sepia(0.3) saturate(1.06) hue-rotate(-14deg) contrast(1.1) brightness(0.98)',
    wash: 'linear-gradient(180deg, rgba(196,142,80,0.28) 0%, rgba(120,88,52,0.14) 50%, rgba(28,20,12,0.42) 100%)',
    washOpacity: 0.92,
    washBlend: 'soft-light',
    vignette: 0.46,
    grain: 0.14,
    dust: 0.12,
  },
  {
    id: 'bioluminescence',
    label: 'Bioluminescence',
    css: 'saturate(1.34) brightness(0.92) contrast(1.14) hue-rotate(-16deg)',
    wash: 'radial-gradient(circle at 50% 70%, rgba(0,180,220,0.3) 0%, rgba(0,60,90,0.18) 45%, rgba(0,6,16,0.5) 100%)',
    washOpacity: 0.92,
    washBlend: 'screen',
    vignette: 0.54,
    grain: 0.09,
    bloom: 0.28,
  },
  {
    id: 'vaporwave',
    label: 'Vaporwave',
    css: 'saturate(1.45) brightness(1.04) contrast(1.02) hue-rotate(-8deg)',
    wash: 'linear-gradient(180deg, rgba(255,110,200,0.3) 0%, rgba(120,90,255,0.16) 50%, rgba(60,220,230,0.26) 100%)',
    washOpacity: 0.9,
    washBlend: 'screen',
    vignette: 0.28,
    grain: 0.11,
    scanlines: 0.1,
    bloom: 0.22,
  },
];

const NOISE_SVG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export function filterById(id?: string | null): VideoFilter {
  return VIDEO_FILTERS.find((filter) => filter.id === id) ?? VIDEO_FILTERS[0];
}

export function filterCss(id?: string | null): string {
  return filterById(id).css;
}

export function grainBackground(): string {
  return NOISE_SVG;
}

/**
 * Menghasilkan titik debu deterministik agar setiap frame render identik
 * (Remotion mewajibkan frame dapat direproduksi persis).
 */
export function dustMotes(count = 40): Array<{ x: number; y: number; r: number; o: number }> {
  const motes: Array<{ x: number; y: number; r: number; o: number }> = [];
  for (let index = 0; index < count; index += 1) {
    const x = (index * 197.3) % 1060 + 10;
    const y = (index * 137.7) % 1900 + 10;
    const r = 0.8 + ((index * 7) % 5) * 0.55;
    const o = 0.2 + ((index * 13) % 6) * 0.09;
    motes.push({ x, y, r, o });
  }
  return motes;
}

/** Pseudo-random stabil per frame untuk efek glitch. */
export function glitchBars(frame: number, count = 6): Array<{ top: number; height: number; shift: number; hue: number; o: number }> {
  const bars: Array<{ top: number; height: number; shift: number; hue: number; o: number }> = [];
  for (let index = 0; index < count; index += 1) {
    const seed = Math.sin((frame + 1) * 12.9898 + index * 78.233) * 43758.5453;
    const frac = seed - Math.floor(seed);
    const seed2 = Math.sin((frame + 1) * 39.3468 + index * 11.135) * 24634.6345;
    const frac2 = seed2 - Math.floor(seed2);
    bars.push({
      top: frac * 100,
      height: 1.2 + frac2 * 3.4,
      shift: (frac2 - 0.5) * 46,
      hue: Math.floor(frac * 360),
      o: 0.25 + frac2 * 0.5,
    });
  }
  return bars;
}
