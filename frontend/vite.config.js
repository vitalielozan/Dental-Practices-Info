import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import precompressAssets from './scripts/precompressAssets.mjs';

function shellTranslations() {
  const moduleId = 'virtual:shell-translations';
  return {
    name: 'shell-translations',
    resolveId(id) {
      if (id === moduleId) return `\0${id}`;
    },
    async load(id) {
      if (id !== `\0${moduleId}`) return;
      const languages = await Promise.all(['de', 'en'].map(async (lang) => {
        const namespaces = await Promise.all(['auth', 'common', 'footer', 'header', 'hero'].map(async (name) => {
          const file = fileURLToPath(new URL(`./public/i18n/${lang}/${name}.json`, import.meta.url));
          this.addWatchFile(file);
          return [name, JSON.parse(await readFile(file, 'utf8'))];
        }));
        return [lang, Object.fromEntries(namespaces)];
      }));
      return `export default ${JSON.stringify(Object.fromEntries(languages))};`;
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    tailwindcss(),
    shellTranslations(),
    precompressAssets(),
  ],
  resolve: {
    alias: { '@': path.resolve('./src') },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
