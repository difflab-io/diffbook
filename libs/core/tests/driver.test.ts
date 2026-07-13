import { it, expect, describe } from 'vitest';
import { Schema } from 'effect';
import { buildInlineConfig, CORE_APP_ROOT } from '../src/astro/driver.js';
import { DiffbookConfigSchema } from '../src/config/schema.js';

const config = Schema.decodeUnknownSync(DiffbookConfigSchema)({
  title: 'D',
  base: '/diffbook/',
});

describe('buildInlineConfig', () => {
  it('is a pure function returning an inline config with configFile disabled', () => {
    const cfg = buildInlineConfig({ cwd: '/proj', config, mode: 'build' });
    expect(cfg.configFile).toBe(false);
    expect(cfg.root).toBe(CORE_APP_ROOT);
    expect(cfg.base).toBe('/diffbook/');
    expect(cfg.outDir).toContain('/proj');
    expect(cfg.mode).toBe('production');
    expect(Array.isArray(cfg.integrations)).toBe(true);
  });

  it('uses development mode for dev', () => {
    const cfg = buildInlineConfig({ cwd: '/proj', config, mode: 'dev' });
    expect(cfg.mode).toBe('development');
  });
});
