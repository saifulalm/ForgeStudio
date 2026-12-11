#!/usr/bin/env node
import crypto from 'node:crypto';
import { createUser, hashPassword } from '../server/src/auth.js';
import { q, nowIso, uid } from '../server/src/db.js';

const DEFAULT_EMAIL = 'ipoela@gmail.com';
const DEFAULT_NAME = 'ipoela';
const ACTOR = 'script:ensure-admin';

const USAGE = `Pastikan akun admin default tersedia.

Pemakaian:
  npm run admin:default   # selalu membuat password baru lalu mencetaknya
  node scripts/ensure-admin.mjs [opsi]

Opsi:
  --email <email>       Email admin (default: ${DEFAULT_EMAIL})
  --name <nama>         Nama tampilan saat akun dibuat
  --password <password> Password yang dipakai saat membuat akun atau meresetnya
  --reset-password      Wajibkan password baru (dibuat acak bila --password kosong)
  --help                Tampilkan bantuan ini

Variabel lingkungan: ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD

Contoh:
  npm run admin:default
  node scripts/ensure-admin.mjs --email bos@studio.id --password "Rahasia#2026"`;

function parseArgs(argv) {
  const opts = {
    email: process.env.ADMIN_EMAIL || DEFAULT_EMAIL,
    name: process.env.ADMIN_NAME || '',
    password: process.env.ADMIN_PASSWORD || '',
    resetPassword: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--reset-password') opts.resetPassword = true;
    else if (arg === '--email' || arg === '--name' || arg === '--password') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) throw new Error(`Nilai untuk ${arg} belum diisi.`);
      if (arg === '--email') opts.email = value;
      if (arg === '--name') opts.name = value;
      if (arg === '--password') opts.password = value;
      i += 1;
    } else {
      throw new Error(`Opsi tidak dikenal: ${arg}`);
    }
  }
  opts.email = String(opts.email).trim().toLowerCase();
  return opts;
}

function randomPassword() {
  return crypto.randomBytes(9).toString('base64url');
}

function audit(action, meta) {
  q.run(
    'INSERT INTO audit_logs (id, user_id, actor_email, action, target, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    uid(),
    null,
    ACTOR,
    action,
    meta.email,
    JSON.stringify(meta),
    nowIso(),
  );
}

function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`Gagal: ${error.message}`);
    console.error('');
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }

  if (opts.help) {
    console.log(USAGE);
    return;
  }

  if (!opts.email.includes('@')) {
    console.error(`Gagal: email tidak valid (${opts.email}).`);
    process.exitCode = 1;
    return;
  }

  const existing = q.get('SELECT id, email, name, role, status FROM users WHERE email = ?', opts.email);
  let action = 'tidak berubah';
  let generatedPassword = '';

  const requestedPassword = opts.password || (opts.resetPassword ? randomPassword() : '');
  if (requestedPassword && requestedPassword.length < 8) {
    console.error('Gagal: password minimal 8 karakter.');
    process.exitCode = 1;
    return;
  }

  if (!existing) {
    const password = requestedPassword || randomPassword();
    createUser({
      email: opts.email,
      name: opts.name || DEFAULT_NAME,
      password,
      role: 'admin',
    });
    if (!opts.password) generatedPassword = password;
    action = 'akun baru dibuat sebagai admin';
    audit('admin.ensure_created', { email: opts.email });
  } else {
    const sets = [];
    const values = [];
    const set = (sql, ...params) => {
      sets.push(sql);
      values.push(...params);
    };
    if (existing.role !== 'admin') {
      set("role = 'admin'");
      action = 'role dinaikkan ke admin';
    }
    if (existing.status !== 'active') {
      set("status = 'active'");
      action = action === 'tidak berubah' ? 'status diaktifkan' : `${action} dan status diaktifkan`;
    }
    if (requestedPassword) {
      const { salt, hash } = hashPassword(requestedPassword);
      set('password_hash = ?', hash);
      set('password_salt = ?', salt);
      action = action === 'tidak berubah' ? 'password diganti' : `${action} dan password diganti`;
      if (!opts.password) generatedPassword = requestedPassword;
    }
    if (sets.length === 0) {
      action = 'sudah admin dan aktif, tidak ada perubahan';
    } else {
      q.run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, ...values, existing.id);
      audit('admin.ensure_updated', { email: opts.email, changes: sets });
    }
  }

  const final = q.get('SELECT email, name, role, status, created_at FROM users WHERE email = ?', opts.email);

  console.log('Admin default siap.');
  console.log(`  Email  : ${final.email}`);
  console.log(`  Nama   : ${final.name}`);
  console.log(`  Role   : ${final.role}`);
  console.log(`  Status : ${final.status}`);
  console.log(`  Aksi   : ${action}`);
  if (generatedPassword) {
    console.log('');
    console.log(`Password baru: ${generatedPassword}`);
    console.log('Catat sekarang dan ganti setelah login pertama (menu Profil).');
  }
}

main();
