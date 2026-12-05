import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAppBin, resolveAppRoot } from '../src/app-root.js';

describe('given the diffbook app resolver', () => {
  it('when resolveAppRoot runs, then it returns a directory with package.json and bin/export.mjs', () => {
    const appRoot = resolveAppRoot();
    expect(existsSync(path.join(appRoot, 'package.json'))).toBe(true);
    expect(existsSync(resolveAppBin('export.mjs'))).toBe(true);
    expect(existsSync(resolveAppBin('serve-static.mjs'))).toBe(true);
  });

  it('when resolveAppBin runs for a missing binary, then it throws an unavailable error', () => {
    expect(() => resolveAppBin('does-not-exist.mjs')).toThrow(/unavailable/);
  });
});
