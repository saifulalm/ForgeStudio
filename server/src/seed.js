import { createUser } from './auth.js';
import { getBrandPresets, getBrandPreset, nowIso, q, uid } from './db.js';
import { heuristicStoryboard } from './services/storyboard.js';

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@storyforge.local';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin#12345';
const DEMO_EMAIL = 'demo@storyforge.local';
const DEMO_PASSWORD = 'Demo#12345';

function seedBrands() {
  if (getBrandPresets().length > 0) return;
  const stamp = nowIso();
  const presets = [
    {
      name: 'Selepas Terang',
      subtitleTemplate: 'SELEPAS TERANG • {scene}',
      palette: { background: '#070b12', accent: '#e4572e', text: '#f5efe6', secondary: '#1a2433' },
      highlights: {
        categories: [
          { name: 'ancaman', color: '#ff3b3b', words: ['gelap', 'bayangan', 'pintu', 'suara', 'hantu', 'kegelapan'] },
          { name: 'emosi', color: '#ffd166', words: ['takut', 'cemas', 'dingin', 'gemetar', 'panik'] },
          { name: 'aksi', color: '#4cc9f0', words: ['berlari', 'membuka', 'menatap', 'berteriak', 'menyentuh'] },
        ],
      },
    },
    {
      name: 'Kumpulan Pahlawan Islam',
      subtitleTemplate: 'KUMPULAN PAHLAWAN ISLAM • {scene}',
      palette: { background: '#120c05', accent: '#d4a24c', text: '#fdf6e9', secondary: '#2a1d0e' },
      highlights: {
        categories: [
          { name: 'tokoh', color: '#ffd166', words: ['Nabi', 'Rasul', 'Musa', 'Ibrahim', 'Muhammad', 'Yusuf'] },
          { name: 'sifat', color: '#9be564', words: ['sabar', 'berani', 'tawakal', 'jujur', 'adil'] },
          { name: 'tempat', color: '#8ecae6', words: ['gurun', 'laut', 'istana', 'kabah', 'madinah'] },
        ],
      },
    },
  ];
  for (const preset of presets) {
    const id = uid();
    q.run(
      `INSERT INTO brand_presets (id, name, subtitle_template, palette, font, highlights, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'Montserrat', ?, ?, ?)`,
      id,
      preset.name,
      preset.subtitleTemplate,
      JSON.stringify(preset.palette),
      JSON.stringify(preset.highlights),
      stamp,
      stamp,
    );
  }
  console.log(`Seed: ${presets.length} brand preset dibuat.`);
}

function ensureAdmin() {
  const existing = q.get('SELECT * FROM users WHERE email = ?', ADMIN_EMAIL);
  if (existing) {
    if (existing.role !== 'admin' || existing.status !== 'active') {
      q.run("UPDATE users SET role = 'admin', status = 'active' WHERE id = ?", existing.id);
    }
    return existing;
  }
  const admin = createUser({ email: ADMIN_EMAIL, name: 'Admin Saiful Studio', password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`Seed: admin dibuat (${ADMIN_EMAIL}).`);
  return admin;
}

function ensureDemo() {
  const existing = q.get('SELECT * FROM users WHERE email = ?', DEMO_EMAIL);
  if (existing) return existing;
  const demo = createUser({ email: DEMO_EMAIL, name: 'Demo Kreator', password: DEMO_PASSWORD, role: 'user' });
  const presets = getBrandPresets();
  const preset = presets.find((item) => /Selepas Terang/i.test(item.name)) ?? presets[0];
  const script = [
    '# SCENE 1',
    'Malam itu hujan turun deras di kampung tua. Rian menatap pintu kayu yang tidak pernah dibuka selama sepuluh tahun.',
    '# SCENE 2',
    'Lampu di ruang tamu berkedip. Dari balik pintu terdengar suara seseorang memanggil namanya dengan pelan.',
    '# SCENE 3',
    'Rian membuka pintu itu. Yang ia temukan bukan ruangan, melainkan lorong gelap yang turun jauh ke bawah tanah.',
  ].join('\n\n');
  const storyboard = heuristicStoryboard({ script, preset, duration: 45 });
  const id = uid();
  const stamp = nowIso();
  q.run(
    `INSERT INTO projects (id, user_id, title, mode, topic, source_script, duration, brand_preset_id, status, storyboard, scenes, created_at, updated_at)
     VALUES (?, ?, ?, 'script', NULL, ?, 45, ?, 'storyboard_ready', ?, ?, ?, ?)`,
    id,
    demo.id,
    'Selepas Terang: Pintu yang Tak Pernah Dibuka',
    script,
    preset.id,
    JSON.stringify(storyboard),
    JSON.stringify(storyboard.scenes),
    stamp,
    stamp,
  );
  console.log(`Seed: contoh proyek dibuat (${id}).`);
  return demo;
}

seedBrands();
ensureAdmin();
ensureDemo();

console.log('\nKredensial seed:');
console.log(`  Admin : ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
console.log(`  Demo  : ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
console.log('Ganti password admin setelah login pertama.\n');
