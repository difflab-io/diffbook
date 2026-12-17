import adapterNode from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

function normalizeBase(raw) {
  if (!raw || raw === '/') return '';
  const withLead = raw.startsWith('/') ? raw : `/${raw}`;
  return withLead.replace(/\/+$/, '');
}

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    appDir: 'assets',
    adapter: adapterNode({ out: process.env.DIFFBOOK_BUILD_OUT || 'dist' }),
    paths: {
      base: normalizeBase(process.env.DIFFBOOK_BASE),
    },
    files: {
      assets: 'static',
    },
  },
};

export default config;
