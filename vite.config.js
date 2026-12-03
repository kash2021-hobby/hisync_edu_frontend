import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, here, '');
  const api = String(env.VITE_API_BASE || 'https://hycinback.ltabai.in').replace(/\/$/, '');
  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@handoff': path.resolve(here, '../../design_handoff_hycin_realty_crm (1)'),
      },
    },
    server: {
      port: 5173,
      fs: { allow: [path.resolve(here, '../..')] },
      proxy: {
        '/api': { target: api, changeOrigin: true },
        '/socket.io': { target: api, ws: true, changeOrigin: true },
      },
    },
  };
});
