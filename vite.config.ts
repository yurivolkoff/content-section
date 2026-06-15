import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  // For GitHub Pages — set via env BASE. HashRouter keeps routes in the
  // fragment, so base only affects asset URLs.
  base: process.env.BASE ?? (command === 'build' ? '/content-section/' : '/'),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
}));
