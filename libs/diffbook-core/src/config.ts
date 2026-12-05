import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import type { BookConfig } from './types.js';

function isWithin(root: string, target: string): boolean {
  return target === root || target.startsWith(`${root}${path.sep}`);
}

export async function loadBookConfig(root: string): Promise<BookConfig> {
  const resolvedRoot = path.resolve(root);
  let input: Partial<BookConfig> = {};

  try {
    const parsed = YAML.parse(await readFile(path.join(resolvedRoot, 'diffbook.yaml'), 'utf8'));
    if (parsed !== null && (typeof parsed !== 'object' || Array.isArray(parsed))) {
      throw new Error('diffbook.yaml must contain an object');
    }
    input = (parsed ?? {}) as Partial<BookConfig>;
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }

  const docs = input.docs ?? './docs';
  if (typeof docs !== 'string') throw new Error('diffbook.yaml docs must be a string');
  const mode = input.mode ?? 'docs';
  if (mode !== 'book' && mode !== 'docs') throw new Error('diffbook.yaml mode must be book or docs');

  const resolvedDocs = path.resolve(resolvedRoot, docs);
  if (!isWithin(resolvedRoot, resolvedDocs)) throw new Error('diffbook.yaml docs must stay within the book root');
  await access(resolvedDocs);

  return {
    ...input,
    title: typeof input.title === 'string' ? input.title : path.basename(resolvedRoot),
    docs,
    mode,
    theme: typeof input.theme === 'string' ? input.theme : 'helical-ui',
  };
}
