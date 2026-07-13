import { FileSystem } from '@effect/platform';
import { Effect } from 'effect';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { HomeData, NavNode, PageFrontmatter, Route, SiteData } from '../contracts/index.js';
import type { DiffbookConfig } from '../config/schema.js';
import { ContentError } from '../errors.js';
import { mergeFrontmatter, parseFrontmatter } from '../frontmatter/merge.js';
import { buildNav, parseSummary } from './nav.js';

export interface LoadSiteDataOptions {
  readonly config: DiffbookConfig;
  readonly cwd: string;
}

const MD_RE = /\.(md|mdx)$/;

/**
 * Compile a simple glob into an anchored RegExp for matching docs-relative paths.
 * Supports `**` (any path segments, incl. `/`), `*` (any run within a segment),
 * and `?` (single non-`/` char). Anchored at both ends so patterns don't over-match
 * as substrings. Paths are normalized to forward slashes before matching.
 */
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

/** True if `relPath` matches any of the given globs (paths normalized to `/`). */
function matchesAny(relPath: string, globs: readonly string[]): boolean {
  const normalized = relPath.split(sep).join('/');
  return globs.some((g) => globToRegExp(g).test(normalized));
}

/** Derive a URL slug from a docs-relative file path (index/README → parent). */
export function slugFromPath(relPath: string): string {
  const noExt = relPath.replace(MD_RE, '');
  const parts = noExt.split(sep).filter(Boolean);
  const last = parts[parts.length - 1];
  if (last === 'index' || last === 'README') parts.pop();
  return parts.join('/');
}

/** Extract the first H1 text from raw markdown (fallback title). */
function firstH1(markdown: string): string | undefined {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim();
}

/** Strip the leading `---\n...\n---` frontmatter block, returning [rawFm, body]. */
function splitFrontmatter(source: string): [string | undefined, string] {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!match) return [undefined, source];
  return [match[1], source.slice(match[0].length)];
}

/** Parse a YAML frontmatter block into an unknown object, as an Effect. */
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

/** Recursively collect *.md/*.mdx paths under a dir (excluding `_`-prefixed files). */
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

/**
 * Load site data (config + nav + routes + home) from the docs directory.
 * Returns an Effect that the Vite plugin bridges via runPromise.
 * effect-patterns.md §5 (FileSystem), content-pipeline.md (frontmatter/slug/nav).
 */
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
        headings: [], // populated at render time via render().headings
      });
    }

    // Nav: SUMMARY.md override, else auto from routes + frontmatter order.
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
    };

    return { config, nav, routes, home };
  });
}
