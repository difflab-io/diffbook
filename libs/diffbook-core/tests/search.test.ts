import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, expect, it } from 'vitest';
import {
  LocalBookSource,
  buildBookSearchIndex,
  makeSnippet,
  rankDocs,
  searchBookPages,
  tokenize,
  type BookSearchDoc,
} from '../src/index.js';

function doc(slug: string, title: string, body: string): BookSearchDoc {
  return { slug, title, fields: { title: tokenize(title), body: tokenize(body) } };
}

it('tokenizes by lowercasing and splitting on non-alphanumerics', () => {
  expect(tokenize('Hello, World! foo-bar_baz')).toEqual(['hello', 'world', 'foo', 'bar', 'baz']);
  expect(tokenize('')).toEqual([]);
});

it('returns every doc unranked for a blank query', () => {
  const docs = [doc('a', 'Alpha', 'first'), doc('b', 'Beta', 'second')];
  const ranked = rankDocs('   ', docs);
  expect(ranked).toHaveLength(2);
  expect(ranked.every((d) => d.score === undefined)).toBe(true);
});

it('ranks title matches above body-only matches and normalizes scores', () => {
  const docs = [
    doc('guide', 'Guide', 'installation steps for the book'),
    doc('api', 'API reference', 'a guide to every endpoint'),
    doc('other', 'Other', 'nothing relevant here'),
  ];
  const ranked = rankDocs('guide', docs);
  expect(ranked.map((d) => d.slug)).toEqual(['guide', 'api']);
  expect(ranked[0]?.score).toBe(1);
  expect(ranked[1]?.score).toBeGreaterThan(0);
  expect(ranked[1]?.score).toBeLessThan(1);
});

const roots: string[] = [];

async function makeBook(): Promise<LocalBookSource> {
  const root = await mkdtemp(path.join(os.tmpdir(), 'diffbook-core-search-'));
  roots.push(root);
  await mkdir(path.join(root, 'docs', 'guide'), { recursive: true });
  await writeFile(path.join(root, 'diffbook.yaml'), 'title: Test Book\ndocs: docs\nmode: docs\ntheme: default\n');
  await writeFile(path.join(root, 'docs', 'index.md'), '# Test Book\n\nWelcome to the test book.\n');
  await writeFile(path.join(root, 'docs', 'guide', 'index.mdx'), '# Guide\n\nIsland content lives here.\n');
  return new LocalBookSource(root);
}

afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
});

it('builds a per-book search index limited to that book', async () => {
  const source = await makeBook();
  const index = await buildBookSearchIndex(source);
  expect(index.map((d) => d.slug).sort()).toEqual(['', 'guide']);
  const guide = index.find((d) => d.slug === 'guide');
  expect(guide?.fields.title).toEqual(['guide']);
  expect(guide?.fields.body).toContain('island');
});

it('searches pages natively and attaches a match snippet', async () => {
  const source = await makeBook();
  const hits = await searchBookPages(source, 'island content');
  expect(hits).toHaveLength(1);
  expect(hits[0]?.slug).toBe('guide');
  expect(hits[0]?.snippet).toContain('Island content lives here');
});

it('extracts snippets around the first matching term', () => {
  const body = `${'filler word '.repeat(30)}needle in the middle ${'tail '.repeat(30)}`;
  const snippet = makeSnippet(body, 'needle');
  expect(snippet).toMatch(/^…/);
  expect(snippet).toContain('needle in the middle');
  expect(makeSnippet('# Title\n\n```ts\ncode()\n```\nSome **prose** text.', 'prose')).toContain('Some prose text');
  const mdx = '<Notice title="MDX">Island content</Notice>\n\n<Mermaid code={"flowchart LR\\n  A --> B"} />';
  expect(makeSnippet(mdx, 'island')).toContain('Island content');
  expect(makeSnippet(mdx, 'island')).not.toContain('Mermaid');
});
