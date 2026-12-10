export interface VideoFilter {
  id: string;
  label: string;
  css: string;
  wash?: string;
  washOpacity?: number;
  washBlend?: 'normal' | 'overlay' | 'soft-light' | 'screen' | 'multiply' | 'color';
  vignette?: number;
  grain?: number;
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
