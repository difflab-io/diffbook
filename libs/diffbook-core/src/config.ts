import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import type { BookConfig } from './types.js';

const ASSET_MIME_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

function isWithin(root: string, target: string): boolean {
  return target === root || target.startsWith(`${root}${path.sep}`);
}

function isDirectUri(value: string): boolean {
  return /^(https?:\/\/|\/\/|data:|\/)/i.test(value);
}

async function resolveAssetUri(resolvedRoot: string, field: string, value: unknown): Promise<string | undefined> {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new Error(`diffbook.yaml ${field} must be a string`);
  if (isDirectUri(value)) return value;
  const target = path.resolve(resolvedRoot, value);
  if (!isWithin(resolvedRoot, target)) {
    throw new Error(`diffbook.yaml ${field} must stay within the book root`);
  }
  const mime = ASSET_MIME_TYPES[path.extname(target).toLowerCase()] ?? 'application/octet-stream';
  const bytes = await readFile(target);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}

async function readRawBookConfig(resolvedRoot: string): Promise<Partial<BookConfig>> {
  try {
    const parsed = YAML.parse(await readFile(path.join(resolvedRoot, 'diffbook.yaml'), 'utf8'));
    if (parsed !== null && (typeof parsed !== 'object' || Array.isArray(parsed))) {
      throw new Error('diffbook.yaml must contain an object');
    }
    return (parsed ?? {}) as Partial<BookConfig>;
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return {};
  }
}

function optionalFields(
  logo?: string,
  favicon?: string,
  home?: BookConfig['home'],
  cover?: string,
): Partial<BookConfig> {
  return {
    ...(logo !== undefined ? { logo } : {}),
    ...(favicon !== undefined ? { favicon } : {}),
    ...(home ? { home: { ...home, ...(cover !== undefined ? { cover } : {}) } } : {}),
  };
}

export async function loadBookConfig(root: string): Promise<BookConfig> {
  const resolvedRoot = path.resolve(root);
  const input = await readRawBookConfig(resolvedRoot);

  const docs = input.docs ?? './docs';
  if (typeof docs !== 'string') throw new Error('diffbook.yaml docs must be a string');
  const mode = input.mode ?? 'docs';
  if (mode !== 'book' && mode !== 'docs') throw new Error('diffbook.yaml mode must be book or docs');

  const resolvedDocs = path.resolve(resolvedRoot, docs);
  if (!isWithin(resolvedRoot, resolvedDocs)) throw new Error('diffbook.yaml docs must stay within the book root');
  await access(resolvedDocs);

  const logo = await resolveAssetUri(resolvedRoot, 'logo', input.logo);
  const favicon = await resolveAssetUri(resolvedRoot, 'favicon', input.favicon);
  const cover = await resolveAssetUri(resolvedRoot, 'home.cover', input.home?.cover);

  return {
    ...input,
    title: typeof input.title === 'string' ? input.title : path.basename(resolvedRoot),
    docs,
    mode,
    theme: typeof input.theme === 'string' ? input.theme : 'helical-ui',
    ...optionalFields(logo, favicon, input.home, cover),
  };
}
