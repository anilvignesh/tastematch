/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  test: { exclude: ['e2e/**', 'node_modules/**', 'dist/**'] },
  plugins: [react(), tailwindcss()],
  server: { host: true, proxy: { '/ws': { target: 'ws://localhost:8787', ws: true } } },
});
