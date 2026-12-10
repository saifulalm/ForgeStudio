export const SKIES = [
  { value: 'night_stars', label: 'Malam berbintang' },
  { value: 'maghrib_to_night', label: 'Maghrib ke malam' },
  { value: 'red_dawn', label: 'Fajar merah' },
  { value: 'desert_dusk', label: 'Gurun senja' },
  { value: 'wood_room', label: 'Ruang kayu' },
  { value: 'palace_hall', label: 'Aula istana' },
  { value: 'dark_forest', label: 'Hutan gelap' },
];

export const ENVIRONMENTS = [
  { value: 'bamboo_forest', label: 'Hutan bambu' },
  { value: 'desert_dunes', label: 'Bukit pasir' },
  { value: 'sea_walls_split', label: 'Laut terbelah' },
  { value: 'palace_silhouette', label: 'Siluet istana' },
  { value: 'wood_window', label: 'Jendela kayu' },
  { value: 'mist_layer', label: 'Kabut' },
  { value: 'god_rays', label: 'Berkas cahaya' },
];

export const ACTORS = [
  { value: 'silhouette_prophet_staff', label: 'Siluet bertongkat' },
  { value: 'caravan', label: 'Kafilah' },
  { value: 'pharaoh_army', label: 'Pasukan Firaun' },
  { value: 'horror_shadow_tall', label: 'Bayangan tinggi' },
  { value: 'protagonist_flashlight', label: 'Tokoh + senter' },
  { value: 'child_sitting', label: 'Anak duduk' },
  { value: 'mother_praying', label: 'Ibu berdoa' },
  { value: 'hudhud_bird', label: 'Burung hudhud' },
  { value: 'throne', label: 'Singgasana' },
];

export const CAMERAS = [
  { value: 'slow_zoom_in', label: 'Zoom in pelan' },
  { value: 'slow_zoom_out', label: 'Zoom out pelan' },
  { value: 'pan_left', label: 'Pan kiri' },
  { value: 'pan_right', label: 'Pan kanan' },
  { value: 'pan_up', label: 'Pan atas' },
  { value: 'micro_shake', label: 'Getar halus' },
  { value: 'scare_shake', label: 'Getar horor' },
  { value: 'flash_teleport', label: 'Kedip pindah' },
  { value: 'water_ripple', label: 'Riak air' },
  { value: 'lamp_flicker', label: 'Lampu berkedip' },
  { value: 'fade_to_black', label: 'Pudar ke hitam' },
];

export const MOODS = [
  { value: 'tenang', label: 'Tenang' },
  { value: 'tegang', label: 'Tegang' },
  { value: 'horor', label: 'Horor' },
  { value: 'haru', label: 'Haru' },
  { value: 'epik', label: 'Epik' },
  { value: 'mistis', label: 'Mistis' },
  { value: 'heroik', label: 'Heroik' },
];

export const VOICES = [
  { value: 'id-ID-ArdiNeural', label: 'Ardi (pria, Indonesia)' },
  { value: 'id-ID-GadisNeural', label: 'Gadis (wanita, Indonesia)' },
  { value: 'en-US-GuyNeural', label: 'Guy (pria, Inggris)' },
  { value: 'en-US-AriaNeural', label: 'Aria (wanita, Inggris)' },
];

export const VIDEO_FILTERS = [
  { value: 'none', label: 'Tanpa filter', swatch: 'linear-gradient(135deg,#1f2937,#374151)' },
  { value: 'cinematic', label: 'Cinematic Teal & Orange', swatch: 'linear-gradient(135deg,#ff8a4c,#1f4a5f)' },
  { value: 'golden_hour', label: 'Golden Hour', swatch: 'linear-gradient(135deg,#ffcf8a,#7a3e18)' },
  { value: 'blue_hour', label: 'Blue Hour', swatch: 'linear-gradient(135deg,#3a66a8,#0a1226)' },
  { value: 'noir', label: 'Film Noir', swatch: 'linear-gradient(135deg,#e5e5e5,#0a0a0c)' },
  { value: 'vintage', label: 'Vintage Super 8', swatch: 'linear-gradient(135deg,#d6a660,#341e10)' },
  { value: 'pastel', label: 'Dreamy Pastel', swatch: 'linear-gradient(135deg,#ffd6e8,#d6e8ff)' },
  { value: 'neon', label: 'Cyberpunk Neon', swatch: 'linear-gradient(135deg,#ff0080,#00e5ff)' },
  { value: 'mono', label: 'High-Key Mono', swatch: 'linear-gradient(135deg,#ffffff,#4b5563)' },
  { value: 'desert_dusk', label: 'Desert Dusk', swatch: 'linear-gradient(135deg,#ff9256,#1e1a40)' },
];

export function filterLabel(value) {
  return VIDEO_FILTERS.find((item) => item.value === value)?.label ?? 'Tanpa filter';
}

export const DURATION_MIN = 20;
export const DURATION_MAX = 180;
export const DURATION_PRESETS = [30, 45, 60, 75, 90, 120];

export function clampDuration(value, fallback = 60) {
  const parsed = Math.round(Number(value));
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(DURATION_MAX, Math.max(DURATION_MIN, parsed));
}

export function formatSeconds(total) {
  const seconds = Math.max(0, Math.round(Number(total) || 0));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}m ${String(rest).padStart(2, '0')}s`;
}

export const STATUS_META = {
  draft: { label: 'Draft', color: 'default' },
  storyboard_ready: { label: 'Storyboard siap', color: 'info' },
  audio_ready: { label: 'Audio siap', color: 'warning' },
  rendering: { label: 'Merender', color: 'secondary' },
  completed: { label: 'Selesai', color: 'success' },
  error: { label: 'Error', color: 'error' },
};

export function statusMeta(status) {
  return STATUS_META[status] ?? { label: status, color: 'default' };
}
