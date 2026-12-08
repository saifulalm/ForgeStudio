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
