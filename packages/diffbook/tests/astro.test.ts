import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveLocalAstro } from '../src/commands/astro.js';

// Build a temp project with a fake locally-installed `astro` package (optionally
// with a custom `bin` field) so we can exercise the resolver without a real
// astro dependency. mkdtemp paths can be symlinks (/tmp → /private/tmp on
// macOS), and require.resolve returns the realpath — so realpath the root too.
// Pass `null` for `bin` to omit the field entirely (a default param would turn a
// literal `undefined` back into the default object, masking the no-bin case).
function makeProjectWithAstro(bin: unknown = { astro: 'astro.js' }): { cwd: string; astroDir: string } {
  const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'diffbook-astro-')));
  const astroDir = join(cwd, 'node_modules', 'astro');
  mkdirSync(astroDir, { recursive: true });
  const pkg: Record<string, unknown> = { name: 'astro' };
  if (bin != null) pkg.bin = bin;
  writeFileSync(join(astroDir, 'package.json'), JSON.stringify(pkg));
  writeFileSync(join(astroDir, 'astro.js'), '#!/usr/bin/env node\n');
  return { cwd, astroDir };
}

describe('resolveLocalAstro', () => {
  it('resolves the local astro bin entry from cwd', () => {
    const { cwd, astroDir } = makeProjectWithAstro();
    expect(resolveLocalAstro(cwd)).toBe(join(astroDir, 'astro.js'));
  });

  it('supports a string `bin` field', () => {
    const { cwd, astroDir } = makeProjectWithAstro('astro.js');
    expect(resolveLocalAstro(cwd)).toBe(join(astroDir, 'astro.js'));
  });

  it('throws (never falls back) when the installed astro declares no bin entry', () => {
    const { cwd } = makeProjectWithAstro(null);
    expect(() => resolveLocalAstro(cwd)).toThrow(/no "astro" bin entry/);
  });
});
