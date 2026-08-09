import path from 'node:path';
import { loadBookConfig } from './config.js';
import { buildBookTree, readBookPage } from './content.js';
import type { BookConfig, BookPage, BookSource, BookSourceDescriptor, BookTreeNode } from './types.js';

export class GitBookUnavailableError extends Error {
  constructor(readonly source: Extract<BookSourceDescriptor, { type: 'git' }>) {
    super(`Git book ${source.url} is registered but unavailable until a Diffbook importer is implemented`);
    this.name = 'GitBookUnavailableError';
  }
}

export class LocalBookSource implements BookSource {
  readonly descriptor: Extract<BookSourceDescriptor, { type: 'local' }>;

  constructor(root: string) {
    this.descriptor = { type: 'local', root: path.resolve(root) };
  }

  config(): Promise<BookConfig> {
    return loadBookConfig(this.descriptor.root);
  }

  async docsDirectory(): Promise<string> {
    return path.resolve(this.descriptor.root, (await this.config()).docs);
  }

  async tree(): Promise<BookTreeNode[]> {
    const config = await this.config();
    return buildBookTree(this.descriptor.root, config.docs);
  }

  async page(slug: string): Promise<BookPage | null> {
    const config = await this.config();
    return readBookPage(this.descriptor.root, config.docs, slug);
  }
}

export function resolveBookSource(descriptor: BookSourceDescriptor): BookSource {
  if (descriptor.type === 'local') return new LocalBookSource(descriptor.root);
  throw new GitBookUnavailableError(descriptor);
}
