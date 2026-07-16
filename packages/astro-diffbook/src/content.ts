import { FileSystem } from '@effect/platform';
import { Effect, ParseResult, Schema } from 'effect';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { DiffbookOptions } from './options.js';
import type { Heading, HomeData, NavNode, PageFrontmatter, Route, SiteData } from './types/index.js';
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
      top.push({ label, link: route.url, order: route.frontmatter.order });
      continue;
    }
    const group = segments[0]!;
    let node = roots.get(group);
    if (!node) {
      node = { label: group, items: [] };
      roots.set(group, node);
      top.push(node);
    }
    node.items!.push({
      label,
      link: route.url,
      order: route.frontmatter.order,
    });
  }

  return top;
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
    const docsDir = resolve(cwd, config.docs);

    const exists = yield* fs
      .exists(docsDir)
      .pipe(Effect.mapError((cause) => new ContentError({ message: `Cannot stat ${docsDir}`, cause })));
    if (!exists) {
      return yield* Effect.fail(new ContentError({ message: `Docs directory not found: ${docsDir}` }));
    }

    const files = yield* collectMarkdown(fs, docsDir);
    const excluded = config.srcExclude ?? [];

    const routes: Route[] = [];
    for (const abs of files) {
      const rel = relative(docsDir, abs);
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
      routes.push({
        slug,
        url: slug === '' ? '/' : `/${slug}`,
        frontmatter,
        headings: [],
      });
    }

    const summaryPath = resolve(docsDir, 'SUMMARY.md');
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

    const home: HomeData = {
      title: config.home.title ?? config.title,
      tagline: config.home.tagline,
      cover: config.home.cover,
      toc: config.home.toc,
      actions: config.home.actions ? [...config.home.actions] : undefined,
      notice: config.home.notice ? { ...config.home.notice } : undefined,
    };

    return { config, nav, routes, home };
  });
}
