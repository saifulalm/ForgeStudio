import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:3005';
const basePath = (process.env.VITE_BASE_PATH || '/').replace(/\/$/, '');

// Proxy untuk path ber-prefix (mis. "/forge/api"). Path tanpa prefix tetap
// ditangani seperti biasa, jadi dev lokal tidak berubah perilakunya.
const prefixProxy = basePath
  ? Object.fromEntries(
      ['/api', '/media', '/socket.io'].map((key) => [
        `${basePath}${key}`,
        {
          target: apiTarget,
          changeOrigin: false,
          // Buang prefix sebelum meneruskan ke backend, mis.
          // "/forge/api/auth/login" -> "/api/auth/login".
          rewrite: (path) => path.replace(new RegExp(`^${basePath}`), '') || '/',
          ...(key === '/socket.io' ? { ws: true } : {}),
        },
      ]),
    )
  : {};

export default defineConfig({
  plugins: [react()],
  // Path prefix saat dev preview di belakang nginx (mis. /forge/).
  // Di produksi (base '/') tidak ada prefix, jadi URL tetap seperti biasa.
  base: process.env.VITE_BASE_PATH || '/',
  server: {
    port: Number(process.env.VITE_PORT || 3006),
    host: true,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: false },
      '/media': { target: apiTarget, changeOrigin: false },
      '/socket.io': { target: apiTarget, ws: true, changeOrigin: false },
      ...prefixProxy,
    },
    fs: { allow: ['..'] },
  },
  resolve: {
    dedupe: ['react', 'react-dom', 'remotion', '@remotion/player'],
  },
  optimizeDeps: {
    exclude: ['@storyforge/remotion'],
  },
});
