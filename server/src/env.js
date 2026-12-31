/**
 * Pemuat `.env` ringkas tanpa dependency tambahan.
 *
 * Dipakai supaya API key (dan konfigurasi lain) bisa ditaruh di file `.env`
 * pada server produksi, bukan hanya di environment PM2.
 *
 * Aturan:
 * - Baris kosong dan komentar (`#`) diabaikan.
 * - `KEY=value`; nilai boleh diapit tanda kutip tunggal atau ganda.
 * - Nilai yang sudah ada di `process.env` TIDAK ditimpa, sehingga env dari
 *   PM2 / systemd / shell selalu menang atas file `.env`.
 * - Tidak ada file `.env` -> fungsi ini diam-diam tidak melakukan apa-apa.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));

/** Direktori root repo: server/src/env.js -> server/src -> server -> <root> */
export const REPO_ROOT = path.resolve(SRC_DIR, '..', '..');

function parseEnvFile(content) {
  const out = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    if (!key) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"') && value.length > 1) ||
      (value.startsWith("'") && value.endsWith("'") && value.length > 1)
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

/**
 * Muat `.env` ke `process.env` bila variabelnya belum ada.
 * @param {string[]} [dirs] daftar direktori yang diperiksa, urut prioritas
 * @returns {string[]} daftar file yang berhasil dimuat
 */
export function loadEnv(dirs = [REPO_ROOT, path.join(REPO_ROOT, 'server')]) {
  const loaded = [];
  for (const dir of dirs) {
    const file = path.join(dir, '.env');
    let content;
    try {
      if (!fs.existsSync(file)) continue;
      content = fs.readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    let parsed;
    try {
      parsed = parseEnvFile(content);
    } catch {
      continue;
    }
    let added = 0;
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined) {
        process.env[key] = value;
        added += 1;
      }
    }
    if (added > 0) {
      loaded.push(file);
      console.log(`[env] memuat ${added} variabel dari ${file}`);
    }
  }
  return loaded;
}

// Muat otomatis saat modul ini diimpor. `index.js` mengimpornya sebagai
// import pertama, sehingga process.env terisi sebelum modul lain dievaluasi.
loadEnv();
