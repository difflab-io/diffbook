import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

const appRoot = fileURLToPath(new URL('.', import.meta.url));
const src = fileURLToPath(new URL('./src', import.meta.url));
const monorepoUiEntry = path.resolve(appRoot, '../../libs/ui/src/index.ts');
const vendoredUiEntry = path.resolve(appRoot, 'vendor/ui/index.ts');
const diffbookUiEntry = existsSync(monorepoUiEntry) ? monorepoUiEntry : vendoredUiEntry;

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: [
      { find: '$env/dynamic/private', replacement: path.resolve(appRoot, 'tests/unit/env-private-shim.ts') },
      { find: '$env/dynamic/public', replacement: path.resolve(appRoot, 'tests/unit/env-public-shim.ts') },
      { find: '$env/static/public', replacement: path.resolve(appRoot, 'tests/unit/env-public-shim.ts') },
      { find: '$app/paths', replacement: path.resolve(appRoot, 'tests/unit/app-paths-shim.ts') },
      { find: '$lib', replacement: path.resolve(src, 'lib') },
      { find: '@diffbook/ui', replacement: diffbookUiEntry },
      { find: /^@\//, replacement: `${src}/` },
      { find: /^#\//, replacement: `${src}/` },
    ],
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    passWithNoTests: true,
    fileParallelism: false,
  },
});
