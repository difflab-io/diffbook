/**
 * Build-time OG metadata fetcher with disk cache.
 *
 * Fetches Open Graph / Twitter Card metadata for URLs found in `<Bookmark>`
 * components. Results are cached to `.diffbook/.cache/og/<sha1(url)>.json`
 * with a 7-day TTL so rebuilds reuse data without re-fetching.
 *
 * Never throws — on any fetch/parse failure, returns a minimal `{ url }`
 * so the Bookmark component degrades to a plain link.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface OgCard {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

interface CacheEntry {
  fetchedAt: number;
  card: OgCard;
}

const TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function sha1(input: string): string {
  return createHash('sha1').update(input).digest('hex');
}

function cacheDir(cwd: string): string {
  return resolve(cwd, '.diffbook', '.cache', 'og');
}

function cachePath(cwd: string, url: string): string {
  return resolve(cacheDir(cwd), `${sha1(url)}.json`);
}

function readCache(cwd: string, url: string): OgCard | undefined {
  const path = cachePath(cwd, url);
  if (!existsSync(path)) return undefined;

  try {
    const raw = readFileSync(path, 'utf-8');
    const entry = JSON.parse(raw) as CacheEntry;
    if (Date.now() - entry.fetchedAt > TTL_MS) return undefined; // stale
    return entry.card;
  } catch {
    return undefined;
  }
}

function writeCache(cwd: string, url: string, card: OgCard): void {
  try {
    const dir = cacheDir(cwd);
    mkdirSync(dir, { recursive: true });
    const entry: CacheEntry = { fetchedAt: Date.now(), card };
    writeFileSync(cachePath(cwd, url), JSON.stringify(entry, null, 2), 'utf-8');
  } catch {
    // Swallow disk errors (read-only FS, ENOSPC, permissions) — caching is
    // best-effort and must never fail the build.
  }
}

/**
 * Fetch OG metadata for a single URL. Returns cached data when available and
 * fresh (within 7-day TTL). On any failure returns `{ url }` so the component
 * renders a graceful fallback link.
 */
export async function fetchOg(url: string, cwd: string): Promise<OgCard> {
  // Check cache first
  const cached = readCache(cwd, url);
  if (cached) return cached;

  try {
    // Dynamic import to avoid issues with CJS/ESM interop at module load time
    const ogs = (await import('open-graph-scraper')).default;
    const { result } = await ogs({ url, timeout: 10 });
    // open-graph-scraper often returns a site-relative favicon (e.g.
    // `/favicon.ico`). Bookmark renders it verbatim as `<img src>`, so
    // absolutize it against the page URL or it 404s on the docs origin.
    // Guard against a malformed value throwing — this module must never
    // fail the build.
    let favicon: string | undefined;
    if (result.favicon) {
      try {
        favicon = new URL(result.favicon, url).href;
      } catch {
        favicon = undefined;
      }
    }
    // open-graph-scraper can return a page-relative og:image (e.g. `lengyel.jpg`).
    // Bookmark renders it verbatim as `<img src>`, so absolutize it against the
    // page URL — otherwise it 404s on the docs origin (same as favicon above).
    // Guard against a malformed value throwing; this module must never fail the build.
    let image: string | undefined;
    const rawImage = result.ogImage?.[0]?.url;
    if (rawImage) {
      try {
        image = new URL(rawImage, url).href;
      } catch {
        image = undefined;
      }
    }
    const card: OgCard = {
      url,
      title: result.ogTitle,
      description: result.ogDescription,
      image,
      siteName: result.ogSiteName,
      favicon,
    };
    writeCache(cwd, url, card);
    return card;
  } catch {
    // Fail gracefully — return minimal card so the component degrades to a link
    const fallback: OgCard = { url };
    writeCache(cwd, url, fallback);
    return fallback;
  }
}

/**
 * Scan markdown/MDX source bodies for `<Bookmark url="..." />` and return the
 * set of unique URLs found.
 */
export function scanBookmarkUrls(bodies: readonly string[]): Set<string> {
  // Match <Bookmark ... url="..." ... /> or <Bookmark ... url='...' ...>
  // The url attribute may appear anywhere in the tag's attributes.
  const RE = /<Bookmark\s[^>]*?url=["']([^"']+)["'][^>]*?\/?>/g;
  const urls = new Set<string>();
  for (const body of bodies) {
    let m;
    while ((m = RE.exec(body)) !== null) {
      if (m[1]) urls.add(m[1]);
    }
    // Reset regex lastIndex for next body
    RE.lastIndex = 0;
  }
  return urls;
}

/**
 * Fetch OG data for all discovered bookmark URLs (with bounded concurrency).
 */
export async function resolveOgCards(urls: Iterable<string>, cwd: string): Promise<Record<string, OgCard>> {
  const cards: Record<string, OgCard> = {};
  const entries = [...urls];
  if (entries.length === 0) return cards;

  // Bounded concurrency (max 5 concurrent fetches to be polite)
  const CONCURRENCY = 5;
  for (let i = 0; i < entries.length; i += CONCURRENCY) {
    const batch = entries.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map((url) => fetchOg(url, cwd)));
    for (let j = 0; j < batch.length; j++) {
      const url = batch[j]!;
      cards[url] = results[j]!;
    }
  }

  return cards;
}
