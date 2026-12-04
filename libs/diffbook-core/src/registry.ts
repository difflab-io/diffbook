import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { DiffbookRegistry, RegisteredBook } from './types.js';

export function diffbookHome(): string {
  return process.env.DIFFBOOK_HOME ?? path.join(os.homedir(), '.diffbook');
}

export function registryPath(): string {
  return path.join(diffbookHome(), 'registry.json');
}

function isRegisteredBook(value: unknown): value is RegisteredBook {
  if (!value || typeof value !== 'object') return false;
  const book = value as Partial<RegisteredBook>;
  if (typeof book.slug !== 'string' || typeof book.title !== 'string') return false;
  if (typeof book.registeredAt !== 'string' || typeof book.lastOpenedAt !== 'string') return false;
  if (!book.source || typeof book.source !== 'object') return false;
  if (book.source.type === 'local') return typeof book.source.root === 'string';
  return (
    book.source.type === 'git' &&
    typeof book.source.url === 'string' &&
    (book.source.ref === undefined || typeof book.source.ref === 'string') &&
    (book.source.subdirectory === undefined || typeof book.source.subdirectory === 'string')
  );
}

function validateRegistry(value: unknown): DiffbookRegistry {
  if (!value || typeof value !== 'object') throw new Error('Diffbook registry must contain an object');
  const registry = value as Partial<DiffbookRegistry>;
  if (
    registry.version !== 1 ||
    !registry.books ||
    typeof registry.books !== 'object' ||
    Array.isArray(registry.books)
  ) {
    throw new Error('Diffbook registry must have version 1 and a books object');
  }
  for (const [slug, book] of Object.entries(registry.books)) {
    if (!isRegisteredBook(book) || book.slug !== slug)
      throw new Error(`Diffbook registry has an invalid book: ${slug}`);
  }
  return registry as DiffbookRegistry;
}

export async function readRegistry(): Promise<DiffbookRegistry> {
  try {
    return validateRegistry(JSON.parse(await readFile(registryPath(), 'utf8')));
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { version: 1, books: {} };
    throw error;
  }
}

export async function writeRegistry(registry: DiffbookRegistry): Promise<void> {
  validateRegistry(registry);
  const file = registryPath();
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify(registry, null, 2)}\n`, 'utf8');
  await rename(temporary, file);
}

export async function upsertBook(book: RegisteredBook): Promise<RegisteredBook> {
  const registry = await readRegistry();
  registry.books[book.slug] = book;
  await writeRegistry(registry);
  return book;
}

export function uniqueSlug(base: string, books: DiffbookRegistry['books']): string {
  let slug = base;
  let suffix = 2;
  while (books[slug]) slug = `${base}-${suffix++}`;
  return slug;
}
