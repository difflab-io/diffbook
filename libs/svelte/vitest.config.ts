import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';

/**
 * Vite plugin that resolves the `/pagefind/pagefind.js` dynamic import
 * to a stub module in test environments. The real Pagefind index only
 * exists after a full production build, so tests must mock it.
 */
function pagefindStub(): Plugin {
  return {
    name: 'pagefind-stub',
    resolveId(id) {
      if (id === '/pagefind/pagefind.js') {
        return '\0pagefind-stub';
      }
    },
    load(id) {
      if (id === '\0pagefind-stub') {
        return 'throw new Error("pagefind not available in test");';
      }
    },
  };
}

/**
 * Stub the diffbook-core virtual modules that provider components import (Search,
 * ThemePicker). At runtime these are provided by the diffbook integration's Vite plugin;
 * in the isolated component test environment we supply minimal fixtures.
 */
function diffbookVirtualStub(): Plugin {
  const stubs: Record<string, string> = {
    'virtual:diffbook/content': 'export default { routes: [], nav: [], home: {} };',
    'virtual:diffbook/config': 'export default { base: "/", title: "Test" };',
    'virtual:diffbook/themes': 'export default { names: ["default"], active: "default", enabled: false };',
  };
  return {
    name: 'diffbook-virtual-stub',
    resolveId(id) {
      if (id in stubs) return '\0' + id;
    },
    load(id) {
      if (id.startsWith('\0virtual:diffbook/')) return stubs[id.slice(1)];
    },
  };
}

export default defineConfig({
  plugins: [svelte({ hot: false }), pagefindStub(), diffbookVirtualStub()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    globals: true,
    setupFiles: ['tests/setup.ts'],
  },
  resolve: {
    conditions: ['browser'],
  },
});
