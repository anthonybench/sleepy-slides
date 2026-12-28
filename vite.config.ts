import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API = `http://localhost:${process.env.PORT ?? 7171}`;

export default defineConfig({
  plugins: [react()],
  root: 'web',
  publicDir: '../public',
  build: { outDir: '../dist/web', emptyOutDir: true },
  server: {
    host: true,
    port: 5173,
    proxy: { '/api/': API, '/media/': API },
  },
  test: { root: '.', include: ['tests/**/*.test.ts'] },
} as never);
