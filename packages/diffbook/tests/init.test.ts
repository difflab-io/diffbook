import { cpSync, existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEMPLATE_DIR = resolve(HERE, '..', 'src', 'template');

describe('init template', () => {
  const dir = mkdtempSync(join(tmpdir(), 'diffbook-init-'));

  it('template exists and contains an astro.config with diffbook()', () => {
    const cfg = readFileSync(join(TEMPLATE_DIR, 'astro.config.mjs'), 'utf8');
    expect(cfg).toContain('import diffbook from "astro-diffbook"');
    expect(cfg).toContain('diffbook({');
  });

  it('copies + substitutes __TITLE__/__THEME__', () => {
    cpSync(TEMPLATE_DIR, dir, { recursive: true });
    const cfgPath = join(dir, 'astro.config.mjs');
    const filled = readFileSync(cfgPath, 'utf8')
      .replaceAll('__TITLE__', 'Acme Docs')
      .replaceAll('__THEME__', 'anthropic');
    expect(filled).toContain('title: "Acme Docs"');
    expect(filled).toContain('theme: "anthropic"');
    expect(filled).not.toContain('__TITLE__');
    expect(existsSync(join(dir, 'docs', 'index.md'))).toBe(true);
    expect(existsSync(join(dir, 'package.json'))).toBe(true);
  });

  afterAll(() => {
    // temp dir is under the OS tmp; leave cleanup to the OS.
  });
});
