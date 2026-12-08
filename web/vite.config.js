import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3006,
    host: true,
    proxy: {
      '/api': { target: 'http://localhost:3005', changeOrigin: false },
      '/media': { target: 'http://localhost:3005', changeOrigin: false },
      '/socket.io': { target: 'http://localhost:3005', ws: true, changeOrigin: false },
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
