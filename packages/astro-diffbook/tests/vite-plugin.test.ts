import { describe, it, expect } from 'vitest';
import { isServableAsset } from '../src/vite-plugin.js';

describe('isServableAsset', () => {
  it('serves bare static assets (favicon/logo/cover images, fonts)', () => {
    expect(isServableAsset('/favicon.svg', '')).toBe(true);
    expect(isServableAsset('/logo.png', '')).toBe(true);
    expect(isServableAsset('/cover.jpg', '')).toBe(true);
    expect(isServableAsset('/font.woff2', '')).toBe(true);
    expect(isServableAsset('/data.json', '')).toBe(true);
  });

  it('leaves source modules for Vite so dynamic import()s transform', () => {
    // A manim scene lives in an asset dir but is a source module dynamically
    // imported by virtual:diffbook/animations. Piping the raw file would answer
    // the import with untransformed TypeScript and no JS MIME type → the browser
    // rejects it ("Failed to fetch dynamically imported module").
    expect(isServableAsset('/book/.assets/square-to-circle.ts', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.js', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.mjs', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.tsx', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.jsx', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.cjs', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.mts', '')).toBe(false);
    expect(isServableAsset('/book/.assets/scene.cts', '')).toBe(false);
  });

  it('never intercepts requests carrying a Vite module query', () => {
    // Even a static-looking extension must fall through when Vite tags it as a
    // module request (?import), so Vite's transform pipeline owns the response.
    expect(isServableAsset('/favicon.svg', '?import')).toBe(false);
    expect(isServableAsset('/asset.png', '?url')).toBe(false);
    expect(isServableAsset('/scene.ts', '?import')).toBe(false);
    expect(isServableAsset('/some.css', '?raw')).toBe(false);
    expect(isServableAsset('/worker.js', '?worker')).toBe(false);
  });
});
