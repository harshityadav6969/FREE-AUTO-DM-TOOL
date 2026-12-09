import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: true,
      allowedHosts: ['claim-ladder-exile.ngrok-free.dev'],
      hmr: process.env.DISABLE_HMR !== 'true',
      // When server.ts embeds Vite as middleware, the API lives in the same
      // process; proxying /api back to port 3000 would loop forever.
      proxy: process.env.VITE_MIDDLEWARE === '1' ? undefined : {
        '/api': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
        },
        '/auth': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
        },
        '/webhook': {
          target: 'http://127.0.0.1:3000',
          changeOrigin: true,
        },
      },
    },
  };
});