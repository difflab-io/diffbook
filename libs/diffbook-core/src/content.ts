import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { parseFrontmatter } from './frontmatter.js';
import type { BookPage, BookTreeNode } from './types.js';

type OrderedTreeNode = BookTreeNode & { directory?: boolean; order?: number };

function isWithin(root: string, target: string): boolean {
  return target === root || target.startsWith(`${root}${path.sep}`);
}

function pageTitle(data: Record<string, unknown>, body: string, fallback: string): string {
  if (typeof data.title === 'string' && data.title.trim()) return data.title;
  const heading = /^#\s+(.+)$/m.exec(body);
  return heading?.[1]?.trim() || fallback;
}

function pageOrder(data: Record<string, unknown>): number | undefined {
  return typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : undefined;
}

function displayName(value: string): string {
  return value.replace(/[-_]+/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

async function readPageFile(sourcePath: string, slug: string): Promise<BookPage> {
  const raw = await readFile(sourcePath, 'utf8');
  const { data, body } = parseFrontmatter(raw);
  const name = path.basename(sourcePath, path.extname(sourcePath));
  return {
    slug,
    title: pageTitle(data, body, displayName(name)),
    ...(pageOrder(data) === undefined ? {} : { order: pageOrder(data) }),
    ...(data.audience === 'private' ? { audience: 'private' as const } : {}),
    body,
    sourcePath,
    isMdx: path.extname(sourcePath).toLowerCase() === '.mdx',
    isIndex: name.toLowerCase() === 'index' || name.toLowerCase() === 'readme',
  };
}

async function findPage(docsDirectory: string, slug: string): Promise<string | null> {
  const normalized = slug.replace(/^\/+|\/+$/g, '');
  if (normalized && normalized.split('/').some((segment) => !segment || segment === '.' || segment === '..'))
    return null;
  const candidates = normalized
    ? [
        `${normalized}.md`,
        `${normalized}.mdx`,
        path.join(normalized, 'index.md'),
        path.join(normalized, 'index.mdx'),
        path.join(normalized, 'README.md'),
        path.join(normalized, 'README.mdx'),
      ]
    : ['index.md', 'index.mdx', 'README.md', 'README.mdx'];
  for (const candidate of candidates) {
    const file = path.resolve(docsDirectory, candidate);
    if (!isWithin(docsDirectory, file)) return null;
    try {
      if ((await stat(file)).isFile()) return file;
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return null;
}

export async function readBookPage(root: string, docs: string, slug: string): Promise<BookPage | null> {
  const docsDirectory = path.resolve(root, docs);
  const file = await findPage(docsDirectory, slug);
  return file ? readPageFile(file, slug.replace(/^\/+|\/+$/g, '')) : null;
}

const INDEX_FILENAMES = new Set(['index.md', 'index.mdx', 'readme.md', 'readme.mdx']);

function addOrderedNode(nodes: OrderedTreeNode[], node: OrderedTreeNode): void {
  const existingIndex = node.slug === undefined ? -1 : nodes.findIndex((existing) => existing.slug === node.slug);
  if (existingIndex === -1) {
    nodes.push(node);
    return;
  }
  const existing = nodes[existingIndex];
  if (existing.directory === node.directory) return;
  const directoryNode = existing.directory ? existing : node;
  const pageNode = existing.directory ? node : existing;
  nodes[existingIndex] = {
    ...directoryNode,
    title: pageNode.title,
    ...(pageNode.order === undefined ? {} : { order: pageNode.order }),
  };
}

async function readSubdirectoryNode(absolute: string, relative: string, name: string): Promise<OrderedTreeNode | null> {
  const children = await readDirectory(absolute, relative);
  const index = await findPage(absolute, '');
  const slug = relative.split(path.sep).join('/');
  const indexed = index ? await readPageFile(index, slug) : undefined;
  if ((!indexed && children.length === 0) || indexed?.audience === 'private') return null;
  return {
    title: indexed?.title ?? displayName(name),
    slug,
    directory: true,
    ...(children.length ? { children } : {}),
    ...(indexed?.order === undefined ? {} : { order: indexed.order }),
  };
}

async function readFileNode(absolute: string, relative: string, name: string): Promise<OrderedTreeNode | null> {
  if (!/\.mdx?$/i.test(name) || INDEX_FILENAMES.has(name.toLowerCase())) return null;
  const slug = relative.slice(0, -path.extname(relative).length).split(path.sep).join('/');
  const page = await readPageFile(absolute, slug);
  if (page.audience === 'private') return null;
  return { title: page.title, slug, ...(page.order === undefined ? {} : { order: page.order }) };
}

async function readDirectory(directory: string, relativeDirectory: string): Promise<OrderedTreeNode[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nodes: OrderedTreeNode[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const relative = path.join(relativeDirectory, entry.name);
    const absolute = path.join(directory, entry.name);
    const node = entry.isDirectory()
      ? await readSubdirectoryNode(absolute, relative, entry.name)
      : entry.isFile()
        ? await readFileNode(absolute, relative, entry.name)
        : null;
    if (node) addOrderedNode(nodes, node);
  }

  return nodes.sort(
    (left, right) =>
      (left.order ?? Number.POSITIVE_INFINITY) - (right.order ?? Number.POSITIVE_INFINITY) ||
      left.title.localeCompare(right.title),
  );
}

export async function buildBookTree(root: string, docs: string): Promise<BookTreeNode[]> {
  const docsDirectory = path.resolve(root, docs);
  const removeOrder = (node: OrderedTreeNode): BookTreeNode => ({
    title: node.title,
    ...(node.slug === undefined ? {} : { slug: node.slug }),
    ...(node.children ? { children: node.children.map(removeOrder) } : {}),
  });
  return (await readDirectory(docsDirectory, '')).map(removeOrder);
}
