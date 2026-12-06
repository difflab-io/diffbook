import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);

export function resolveAppRoot(): string {
  try {
    const pkgPath = require.resolve('diffbook-app/package.json');
    const dir = path.dirname(pkgPath);
    if (existsSync(path.join(dir, 'package.json'))) return dir;
  } catch {
    // Fall back to monorepo paths when running from source without node_modules resolution.
  }

  const candidates = [
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../apps/book'),
    path.resolve(process.cwd(), 'apps/book'),
  ];
  const found = candidates.find((candidate) => existsSync(path.join(candidate, 'package.json')));
  if (!found) throw new Error('Diffbook app package is unavailable');
  return found;
}

export function resolveAppBin(filename: string): string {
  const binPath = path.join(resolveAppRoot(), 'bin', filename);
  if (!existsSync(binPath)) throw new Error(`Diffbook app binary is unavailable: ${filename}`);
  return binPath;
}
