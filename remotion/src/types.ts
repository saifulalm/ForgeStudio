export interface Scene {
  id: number;
  narration: string;
  mood: string;
  background: string;
  environment: string;
  actors: string[];
  camera: string;
  highlightKeywords?: string[];
  duration: number;
  start?: number;
}

export interface Storyboard {
  title?: string;
  summary?: string;
  scenes: Scene[];
}

export interface BrandPalette {
  background?: string;
  accent?: string;
  text?: string;
  secondary?: string;
}

export interface BrandPreset {
  name: string;
  subtitleTemplate?: string;
  palette?: BrandPalette;
  font?: string;
  highlights?: {
    categories?: Array<{ name: string; color: string; words: string[] }>;
  };
}

export interface VideoProps {
  storyboard: Storyboard;
  brandPreset?: BrandPreset | null;
  audioUrl?: string | null;
  vttUrl?: string | null;
  vttText?: string | null;
  bgmUrl?: string | null;
  bgmVolume?: number;
  fadeOut?: number;
  filter?: string;
  atmosphere?: string;
  width?: number;
  height?: number;
  fps?: number;
}

export interface SubtitleWord {
  text: string;
  start: number;
  end: number;
}
