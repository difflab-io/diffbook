import { describe, it, expect } from 'vitest';
import { resolveAsset, githubOwner } from '../src/assets.js';

describe('resolveAsset', () => {
  it('returns undefined for a missing ref', () => {
    expect(resolveAsset(undefined, '/')).toBeUndefined();
  });

  it('passes external URLs through verbatim', () => {
    expect(resolveAsset('https://x/y.svg', '/base')).toBe('https://x/y.svg');
    expect(resolveAsset('//cdn/y.svg', '/base')).toBe('//cdn/y.svg');
  });

  it('serves a bare filename at <base>/<name>', () => {
    expect(resolveAsset('favicon.svg', '/')).toBe('/favicon.svg');
    expect(resolveAsset('favicon.svg', '/diffbook')).toBe('/diffbook/favicon.svg');
  });

  it('strips a leading public/, assets/, or .assets/ segment (back-compat)', () => {
    expect(resolveAsset('public/favicon.svg', '/')).toBe('/favicon.svg');
    expect(resolveAsset('assets/logo.svg', '/')).toBe('/logo.svg');
    expect(resolveAsset('.assets/cover.png', '/diffbook')).toBe('/diffbook/cover.png');
  });

  it('base-prefixes a root-absolute ref without double-prefixing', () => {
    expect(resolveAsset('/favicon.svg', '/diffbook')).toBe('/diffbook/favicon.svg');
    expect(resolveAsset('/diffbook/favicon.svg', '/diffbook')).toBe('/diffbook/favicon.svg');
  });
});

describe('githubOwner', () => {
  it('extracts the owner from a GitHub repo URL', () => {
    expect(githubOwner('https://github.com/cloudvoyant/diffbook')).toBe('cloudvoyant');
  });
  it('returns undefined for non-GitHub URLs', () => {
    expect(githubOwner('https://example.com/x')).toBeUndefined();
    expect(githubOwner(undefined)).toBeUndefined();
  });
});
