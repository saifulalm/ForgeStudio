import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiTarget = process.env.VITE_API_TARGET || 'http://localhost:3005';

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.VITE_PORT || 3006),
    host: true,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: false },
      '/media': { target: apiTarget, changeOrigin: false },
      '/socket.io': { target: apiTarget, ws: true, changeOrigin: false },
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
