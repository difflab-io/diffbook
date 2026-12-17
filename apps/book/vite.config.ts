import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

const appRoot = fileURLToPath(new URL('.', import.meta.url));
const monorepoUiEntry = path.resolve(appRoot, '../../libs/ui/src/index.ts');
const vendoredUiEntry = path.resolve(appRoot, 'vendor/ui/index.ts');
const diffbookUiEntry = existsSync(monorepoUiEntry) ? monorepoUiEntry : vendoredUiEntry;

export default defineConfig({
  plugins: [tailwindcss(), sveltekit()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '#': fileURLToPath(new URL('./src', import.meta.url)),
      '@diffbook/ui': diffbookUiEntry,
    },
  },
  optimizeDeps: {
    exclude: ['diffbook-core'],
  },
  build: {
    rolldownOptions: {
      external: ['manim-web'],
    },
  },
  ssr: {
    noExternal: ['@diffbook/ui'],
  },
  server: {
    allowedHosts: ['localhost', '127.0.0.1'],
    ...(process.env.DIFFBOOK_PROJECT_ROOT
      ? { fs: { allow: [appRoot, path.resolve(process.env.DIFFBOOK_PROJECT_ROOT)] } }
      : {}),
  },
});
