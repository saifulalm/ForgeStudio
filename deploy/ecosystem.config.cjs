// Konfigurasi PM2 untuk ForgeStudio di server produksi.
//
// Rahasia (API key) TIDAK ditulis di sini. Dua cara:
//   1. taruh di file `.env` di root repo (dicari otomatis oleh server/src/env.js)
//   2. set di shell PM2: pm2 start deploy/ecosystem.config.cjs --update-env
//
// Nilai di `env` di bawah hanya konfigurasi non-rahasia.
module.exports = {
  apps: [
    {
      name: 'forgestudio',
      cwd: '/var/www/ForgeStudio',
      script: 'server/src/index.js',
      env: {
        NODE_ENV: 'production',
        PORT: '3417',
        // Domain yang diizinkan oleh CORS. Pisahkan dengan koma bila ada
        // lebih dari satu (mis. domain + domain www).
        CORS_ORIGINS: 'https://studio.saiful-dev.my.id',
        // Lokasi Chromium untuk render Remotion (wajib di server Linux
        // tanpa Google Chrome terpasang).
        // REMOTION_BROWSER: '/usr/bin/chromium',
        // Set 'true' bila app diakses lewat HTTPS dan ingin memaksa cookie secure.
        COOKIE_SECURE: 'false',
      },
      time: true,
      max_memory_restart: '1G',
    },
  ],
};
