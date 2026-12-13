import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const local = 'http://127.0.0.1:8766';
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/api': { target: local, changeOrigin: true, headers: { origin: local } },
      '/media': { target: local, changeOrigin: true },
    },
  },
});
