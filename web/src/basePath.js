// Prefix path untuk dev preview di belakang nginx (mis. "/forge").
// Di produksi tanpa prefix, semua URL tetap seperti biasa.
const BASE_PATH = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');

export const basePath = BASE_PATH;

/** Awal path absolut (mis. "/media/...") dengan prefix bila perlu. */
export function withBase(path) {
  const value = String(path ?? '');
  if (!value.startsWith('/')) return value;
  if (!BASE_PATH) return value;
  return `${BASE_PATH}${value}`;
}
