import type { OgCardData } from '@diffbook/ui';

/**
 * Server-side Open Graph scraper for the `<Bookmark>` component. `renderMdx`
 * calls this before rendering so the fetched title/description/image/siteName
 * are baked into the static HTML via `globalThis.__DIFFBOOK_OG__` — the map the
 * SSR-only `Bookmark` reads. Results accumulate in that global as a cache, so a
 * URL is fetched at most once per server process.
 */

const OG_TIMEOUT_MS = 6000;
/** OG/meta tags live in `<head>`; cap the body we read so a hostile server
 *  can't stream an unbounded response and exhaust memory (the timeout bounds
 *  time, not bytes). 256 KiB is far more than any real `<head>`. */
const OG_MAX_BYTES = 256 * 1024;

declare global {
  var __DIFFBOOK_OG__: Record<string, OgCardData> | undefined;
}

/**
 * Reject URLs that aren't http(s) or that target loopback / private /
 * link-local hosts or the cloud metadata endpoint. Book-supplied URLs are
 * untrusted in `up`/registry mode, so gating them here prevents SSRF against
 * internal services at render time.
 *
 * Caveat: `redirect: 'follow'` means a response can still hop to a private
 * host after the initial (allowed) URL passes this check. This gates only the
 * initial URL; a full fix would re-validate each redirect hop.
 */
function isSafeOgUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost')) return false;
  if (host === '::1' || host === '0.0.0.0') return false;

  // IPv4 literal: block loopback / private / link-local ranges.
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 127) return false; // 127.0.0.0/8 loopback
    if (a === 10) return false; // 10.0.0.0/8 private
    if (a === 172 && b >= 16 && b <= 31) return false; // 172.16.0.0/12 private
    if (a === 192 && b === 168) return false; // 192.168.0.0/16 private
    if (a === 169 && b === 254) return false; // 169.254.0.0/16 link-local (incl. metadata 169.254.169.254)
    return true;
  }

  // IPv6 literal: block loopback (::1), unique-local (fc00::/7), link-local (fe80::/10).
  if (host.includes(':')) {
    if (host === '::1') return false;
    if (/^f[cd][0-9a-f]{0,2}:/.test(host)) return false; // fc00::/7
    if (/^fe[89ab][0-9a-f]?:/.test(host)) return false; // fe80::/10
    return true;
  }

  return true;
}

/** Pull the first matching <meta property|name="..."> content, order-agnostic. */
function metaContent(html: string, key: string): string | undefined {
  const attr = `(?:property|name)=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`;
  const forward = new RegExp(`<meta[^>]+${attr}[^>]+content=["']([^"']*)["']`, 'i');
  const backward = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+${attr}`, 'i');
  return forward.exec(html)?.[1] ?? backward.exec(html)?.[1];
}

function decodeEntities(value: string | undefined): string | undefined {
  if (!value) return value;
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&#x27;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n: string) => String.fromCodePoint(Number(n)));
}

function absolutize(value: string | undefined, base: string): string | undefined {
  if (!value) return value;
  try {
    return new URL(value, base).href;
  } catch {
    return value;
  }
}

/**
 * Read a response body up to `maxBytes`, aborting once the cap is hit so a
 * hostile server can't stream an unbounded body into memory. Returns the
 * decoded text of whatever was read (the `<head>` we care about comes first).
 */
async function readBodyCapped(response: Response, maxBytes: number): Promise<string> {
  const body = response.body;
  if (!body) return await response.text();

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
        if (total >= maxBytes) break;
      }
    }
  } finally {
    // Stop the underlying transfer; we've read enough.
    await reader.cancel().catch(() => {});
  }

  const buf = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    buf.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(buf);
}

async function fetchOgCard(url: string): Promise<OgCardData | null> {
  if (!isSafeOgUrl(url)) return null;
  try {
    const response = await fetch(url, {
      headers: {
        // Some sites (incl. GitHub) return richer OG tags to a browser-like UA.
        'user-agent': 'Mozilla/5.0 (compatible; diffbook-bookmark/1.0; +https://github.com/cloudvoyant/diffbook)',
        accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(OG_TIMEOUT_MS),
      redirect: 'follow',
    });
    if (!response.ok) return null;
    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('html')) return null;
    const html = await readBodyCapped(response, OG_MAX_BYTES);

    const title =
      decodeEntities(metaContent(html, 'og:title')) ??
      decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim());
    if (!title) return null; // no usable metadata — let Bookmark render its plain fallback

    return {
      url,
      title,
      description: decodeEntities(metaContent(html, 'og:description') ?? metaContent(html, 'description')),
      image: absolutize(metaContent(html, 'og:image') ?? metaContent(html, 'og:image:url'), url),
      siteName: decodeEntities(metaContent(html, 'og:site_name')),
      favicon: absolutize('/favicon.ico', url),
    };
  } catch {
    // Network error, timeout, non-HTML, etc. — Bookmark falls back to a plain link.
    return null;
  }
}

/**
 * Fetch OG cards for `urls` (skipping any already cached in `__DIFFBOOK_OG__`)
 * and merge the results into that global map. The read-filter-then-await-write
 * has a benign TOCTOU: overlapping page renders can each pass the `url in cache`
 * check and fetch the same URL before either writes, so a URL may be fetched
 * more than once. That's harmless — writes only ever add keys and never clear,
 * so renders can't drop each other's data; the last write for a URL wins and
 * subsequent renders hit the cache. Returns nothing — callers read
 * `globalThis.__DIFFBOOK_OG__`.
 */
export async function primeOgCards(urls: string[]): Promise<void> {
  const cache = (globalThis.__DIFFBOOK_OG__ ??= {});
  const pending = [...new Set(urls)].filter((url) => !(url in cache));
  if (pending.length === 0) return;

  const results = await Promise.all(pending.map(async (url) => [url, await fetchOgCard(url)] as const));
  for (const [url, card] of results) {
    // Cache negative results as an empty record too, so we don't re-fetch a URL
    // that has no OG data on every render (Bookmark treats missing title as fallback).
    cache[url] = card ?? { url };
  }
}

/** Extract `<Bookmark url="…" />` URLs from an MDX/Markdown source string. */
export function extractBookmarkUrls(source: string): string[] {
  const urls: string[] = [];
  const re = /<Bookmark\s+[^>]*url=["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) urls.push(match[1]);
  return urls;
}
