import { FileSystem } from '@effect/platform';
import { Effect, ParseResult, Schema } from 'effect';
import GithubSlugger from 'github-slugger';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { DiffbookOptions } from './options.js';
import type { Heading, HomeData, NavNode, OgCard, PageFrontmatter, Route, SiteData } from './types/index.js';
import { resolveOgCards, scanBookmarkUrls } from './og.js';
import { ContentError } from './errors.js';

// ------------------------- frontmatter schema + merge -------------------------

export const PageFrontmatterSchema = Schema.Struct({
  title: Schema.optional(Schema.String),
  date: Schema.optional(Schema.String),
  author: Schema.optional(Schema.String),
  order: Schema.optional(Schema.Number),
  hidden: Schema.optional(Schema.Boolean),
  draft: Schema.optional(Schema.Boolean),
  cover: Schema.optional(Schema.String),
  slug: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  label: Schema.optional(Schema.String),
});

export const parseFrontmatter = (raw: unknown): Effect.Effect<PageFrontmatter, ContentError> =>
  Schema.decodeUnknown(PageFrontmatterSchema)(raw ?? {}).pipe(
    Effect.mapError(
      (parseError) =>
        new ContentError({
          message: ParseResult.TreeFormatter.formatErrorSync(parseError),
          cause: parseError,
        }),
    ),
  );

export const mergeFrontmatter = (computed: PageFrontmatter, fm: PageFrontmatter): PageFrontmatter => {
  const merged: PageFrontmatter = { ...computed };
  for (const key of Object.keys(fm) as (keyof PageFrontmatter)[]) {
    const value = fm[key];
    if (value !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (merged as any)[key] = value;
    }
  }
  return merged;
};

// ------------------------------- toc -------------------------------

export function headingsToToc(
  headings: readonly { depth: number; slug: string; text: string }[],
  opts: { minDepth?: number; maxDepth?: number } = {},
): Heading[] {
  const min = opts.minDepth ?? 2;
  const max = opts.maxDepth ?? 3;
  return headings
    .filter((h) => h.depth >= min && h.depth <= max)
    .map((h) => ({ depth: h.depth, slug: h.slug, text: h.text }));
}

// ------------------------------- nav -------------------------------

export function buildNav(routes: Route[]): NavNode[] {
  const roots = new Map<string, NavNode>();
  const top: NavNode[] = [];

  // Pre-scan: find directory index pages (slug = "dir") and extract their
  // label/order for use as chapter group metadata.
  const chapterMeta = new Map<string, { label?: string; order?: number; link?: string }>();
  for (const route of routes) {
    const segments = route.slug.split('/').filter(Boolean);
    if (segments.length === 1) {
      // Could be a dir index (slug = "features" backed by features/index.md).
      // We detect this by checking if any other route is nested under it.
      const dirName = segments[0]!;
      const hasChildren = routes.some((r) => {
        const s = r.slug.split('/').filter(Boolean);
        return s.length > 1 && s[0] === dirName;
      });
      if (hasChildren) {
        chapterMeta.set(dirName, {
          label: route.frontmatter.label ?? route.frontmatter.title,
          order: route.frontmatter.order,
          link: route.url,
        });
      }
    }
  }

  const sorted = [...routes]
    .filter((r) => r.slug !== '')
    .sort((a, b) => {
      const ao = a.frontmatter.order ?? Number.POSITIVE_INFINITY;
      const bo = b.frontmatter.order ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      return (a.frontmatter.title ?? a.slug).localeCompare(b.frontmatter.title ?? b.slug);
    });

  for (const route of sorted) {
    const label = route.frontmatter.title ?? route.slug;
    const segments = route.slug.split('/').filter(Boolean);
    if (segments.length <= 1) {
      // Check if this is a chapter index — if so, skip adding as a top-level link
      // because it becomes the chapter group's landing instead.
      const dirName = segments[0]!;
      if (chapterMeta.has(dirName)) {
        // This is a chapter index page — don't add as a standalone top-level entry.
        // It will be handled when we create the chapter group from nested routes.
        // But ensure the group node exists with the right metadata.
        if (!roots.has(dirName)) {
          const meta = chapterMeta.get(dirName)!;
          const node: NavNode = {
            label: meta.label ?? humanizeDir(dirName),
            link: meta.link,
            items: [],
            order: meta.order,
          };
          roots.set(dirName, node);
          top.push(node);
        }
        continue;
      }
      top.push({ label, link: route.url, order: route.frontmatter.order });
      continue;
    }
    const group = segments[0]!;
    let node = roots.get(group);
    if (!node) {
      const meta = chapterMeta.get(group);
      node = {
        label: meta?.label ?? humanizeDir(group),
        link: meta?.link,
        items: [],
        order: meta?.order,
      };
      roots.set(group, node);
      top.push(node);
    }
    node.items!.push({
      label,
      link: route.url,
      order: route.frontmatter.order,
    });
  }

  // Sort top-level entries (including chapter groups) by order, then label
  top.sort((a, b) => {
    const ao = a.order ?? Number.POSITIVE_INFINITY;
    const bo = b.order ?? Number.POSITIVE_INFINITY;
    if (ao !== bo) return ao - bo;
    return a.label.localeCompare(b.label);
  });

  return top;
}

/** Convert a directory name like "getting-started" to "Getting Started". */
function humanizeDir(dir: string): string {
  return dir
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function parseSummary(text: string): NavNode[] {
  const LINE_RE = /^(\s*)[-*]\s+\[([^\]]+)\]\(([^)]*)\)/;
  const root: NavNode[] = [];
  const stack: { indent: number; node: NavNode }[] = [];

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(LINE_RE);
    if (!match) continue;
    const indent = match[1]!.length;
    const label = match[2]!.trim();
    const target = match[3]!.trim();
    const link = target ? `/${target.replace(/\.(md|mdx)$/, '').replace(/(^|\/)(index|README)$/, '')}` : undefined;
    const node: NavNode = link ? { label, link } : { label };

    while (stack.length && stack[stack.length - 1]!.indent >= indent) {
      stack.pop();
    }
    if (stack.length === 0) {
      root.push(node);
    } else {
      const parent = stack[stack.length - 1]!.node;
      (parent.items ??= []).push(node);
    }
    stack.push({ indent, node });
  }

  return root;
}

// ------------------------------- loader -------------------------------

export interface LoadSiteDataOptions {
  readonly config: DiffbookOptions;
  readonly cwd: string;
}

const MD_RE = /\.(md|mdx)$/;

function globToRegExp(glob: string): RegExp {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]!;
    if (c === '*') {
      if (glob[i + 1] === '*') {
        re += '.*';
        i++;
      } else {
        re += '[^/]*';
      }
    } else if (c === '?') {
      re += '[^/]';
    } else {
      re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${re}$`);
}

function matchesAny(relPath: string, globs: readonly string[]): boolean {
  const normalized = relPath.split(sep).join('/');
  return globs.some((g) => globToRegExp(g).test(normalized));
}

export function slugFromPath(relPath: string): string {
  const noExt = relPath.replace(MD_RE, '');
  const parts = noExt.split(sep).filter(Boolean);
  const last = parts[parts.length - 1];
  if (last === 'index' || last === 'README') parts.pop();
  return parts.join('/');
}

function firstH1(markdown: string): string | undefined {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim();
}

/**
 * Analyze a raw markdown body: extract ATX headings (with the same slug ids that
 * Astro's rehype-collect-headings generates — github-slugger, strip trailing `-`)
 * and estimate content length in "word-equivalents" for page-number estimation.
 *
 * The length heuristic approximates printed vertical space: a printed page holds
 * roughly WORDS_PER_PAGE (~300) words of prose, so prose contributes its word
 * count. Code takes more vertical space (one statement per line vs ~6-7 words per
 * prose line), so each non-blank code line counts as CODE_LINE_WEIGHT words. A
 * markdown image is a rendered block, so it adds IMAGE_WEIGHT. Each heading also
 * records the running word-equivalent offset before it, so a section's estimated
 * page can be computed as (page start) + offset / WORDS_PER_PAGE.
 */
const CODE_LINE_WEIGHT = 7;
const IMAGE_WEIGHT = 80;

export function analyzeContent(body: string): { headings: Heading[]; wordCount: number } {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let inFence = false;
  let words = 0;

  const wordsIn = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;

  for (const line of body.split(/\r?\n/)) {
    // Track fenced code blocks (``` or ~~~); the delimiter line itself is negligible.
    if (/^(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      if (line.trim()) words += CODE_LINE_WEIGHT;
      continue;
    }

    const match = line.match(/^(#{1,6})\s+(.+)$/);
    if (match) {
      const depth = match[1]!.length;
      const text = match[2]!.trim();
      let slug = slugger.slug(text);
      // Astro strips trailing hyphens from slugs
      if (slug.endsWith('-')) slug = slug.slice(0, -1);
      headings.push({ depth, slug, text, offset: words });
      words += wordsIn(text);
      continue;
    }

    words += wordsIn(line);
    if (/!\[[^\]]*\]\(/.test(line)) words += IMAGE_WEIGHT;
  }

  return { headings, wordCount: words };
}

function splitFrontmatter(source: string): [string | undefined, string] {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return [undefined, source];
  return [match[1], source.slice(match[0].length)];
}

function parseYamlEffect(rawFm: string, file: string): Effect.Effect<unknown, ContentError> {
  return Effect.try({
    try: () => parseYaml(rawFm) as unknown,
    catch: (cause) =>
      new ContentError({
        message: `Invalid frontmatter YAML in ${file}`,
        file,
        cause,
      }),
  });
}

function collectMarkdown(fs: FileSystem.FileSystem, dir: string): Effect.Effect<string[], ContentError> {
  return Effect.gen(function* () {
    const entries = yield* fs
      .readDirectory(dir)
      .pipe(Effect.mapError((cause) => new ContentError({ message: `Cannot read dir ${dir}`, cause })));
    const out: string[] = [];
    for (const name of entries) {
      if (name.startsWith('_')) continue;
      const full = join(dir, name);
      const stat = yield* fs
        .stat(full)
        .pipe(Effect.mapError((cause) => new ContentError({ message: `Cannot stat ${full}`, cause })));
      if (stat.type === 'Directory') {
        const nested = yield* collectMarkdown(fs, full);
        out.push(...nested);
      } else if (MD_RE.test(basename(name))) {
        out.push(full);
      }
    }
    return out;
  });
}

export function loadSiteData({
  config,
  cwd,
}: LoadSiteDataOptions): Effect.Effect<SiteData, ContentError, FileSystem.FileSystem> {
  return Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const contentDir = resolve(cwd, config.contentPath);

    const exists = yield* fs
      .exists(contentDir)
      .pipe(Effect.mapError((cause) => new ContentError({ message: `Cannot stat ${contentDir}`, cause })));
    if (!exists) {
      return yield* Effect.fail(new ContentError({ message: `Content directory not found: ${contentDir}` }));
    }

    const files = yield* collectMarkdown(fs, contentDir);
    const excluded = config.srcExclude ?? [];

    const routes: Route[] = [];
    const bodies: string[] = [];
    for (const abs of files) {
      const rel = relative(contentDir, abs);
      if (matchesAny(rel, excluded)) continue;

      const source = yield* fs.readFileString(abs, 'utf8').pipe(
        Effect.mapError(
          (cause) =>
            new ContentError({
              message: `Failed to read ${abs}`,
              file: abs,
              cause,
            }),
        ),
      );
      const [rawFm, body] = splitFrontmatter(source);
      const rawFmObj = rawFm ? yield* parseYamlEffect(rawFm, abs) : {};
      const parsedFm = yield* parseFrontmatter(rawFmObj);
      const slug = slugFromPath(rel);
      const computed: PageFrontmatter = {
        title: firstH1(body) ?? slug.split('/').pop() ?? slug,
        slug,
      };
      const frontmatter = mergeFrontmatter(computed, parsedFm);
      if (frontmatter.draft) continue;
      bodies.push(body);
      const { headings, wordCount } = analyzeContent(body);
      routes.push({
        slug,
        url: slug === '' ? '/' : `/${slug}`,
        frontmatter,
        headings,
        wordCount,
      });
    }

    // Scan for <Bookmark url="..."> in all bodies and resolve OG metadata
    const bookmarkUrls = scanBookmarkUrls(bodies);
    const ogCards: Record<string, OgCard> = yield* Effect.tryPromise({
      try: () => resolveOgCards(bookmarkUrls, cwd),
      catch: () => new ContentError({ message: 'Failed to resolve OG cards' }),
    });

    const summaryPath = resolve(contentDir, 'SUMMARY.md');
    const hasSummary = yield* fs.exists(summaryPath).pipe(Effect.orElseSucceed(() => false));
    let nav: NavNode[];
    if (hasSummary) {
      const summary = yield* fs.readFileString(summaryPath, 'utf8').pipe(
        Effect.mapError(
          (cause) =>
            new ContentError({
              message: `Failed to read ${summaryPath}`,
              file: summaryPath,
              cause,
            }),
        ),
      );
      nav = parseSummary(summary);
    } else {
      nav = buildNav(routes);
    }

    // Landing hero text falls back to the top-level title/tagline/description so
    // the common case needs no `home` block at all.
    const home: HomeData = {
      title: config.title,
      tagline: config.tagline ?? config.description,
      cover: config.home.cover,
      actions: config.home.actions ? [...config.home.actions] : undefined,
      notice: config.home.notice ? { ...config.home.notice } : undefined,
      author: config.home.author,
    };

    return { config, nav, routes, home, ogCards };
  });
}
