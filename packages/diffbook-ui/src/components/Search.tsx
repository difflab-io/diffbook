// packages/diffbook-ui/src/components/Search.tsx
import * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { Search as SearchIcon } from 'lucide-react';
import { searchOpen } from '../lib/stores.js';
import { InputGroup, InputGroupAddon, InputGroupInput } from './ui/input-group.js';
// Site content (page titles/descriptions/headings) — powers an instant client-side
// search that works in `dev` too, where the Pagefind full-text index (built by
// `diffbook build`) does not exist. Pagefind is used for full-text when available.
import site from 'virtual:diffbook/content';
import config from 'virtual:diffbook/config';

export interface SearchProps {
  placeholder?: string;
}

export interface SearchResult {
  title: string;
  url: string;
  excerpt: string;
  score?: number;
}

// Prepend the configured base path to internal URLs (route urls are base-agnostic).
const base = (config?.base ?? '/').replace(/\/$/, '');
function withBase(url: string): string {
  if (!url || url.startsWith('http')) return url;
  // Guard against a double `<base>/<base>` prefix: Pagefind indexes the built
  // (already base-prefixed) HTML, so its result urls can arrive base-prefixed.
  if (base && (url === base || url.startsWith(base + '/'))) return url;
  return base + url;
}

// Client-side index built from the site routes.
const clientIndex = (site?.routes ?? [])
  .filter((r) => r.slug !== '')
  .map((r) => {
    const title = r.frontmatter?.title ?? r.slug;
    const description = r.frontmatter?.description ?? '';
    const headings = (r.headings ?? []).map((h) => h.text).join(' ');
    return {
      title,
      url: withBase(r.url),
      description,
      text: `${title} ${description} ${headings}`.toLowerCase(),
    };
  });

function clientSearch(q: string): SearchResult[] {
  const needle = q.trim().toLowerCase();
  if (!needle) return [];
  return clientIndex
    .map((e) => {
      const titleHit = e.title.toLowerCase().includes(needle);
      const textHit = e.text.includes(needle);
      if (!titleHit && !textHit) return null;
      return {
        score: titleHit ? 0 : 1,
        result: {
          title: e.title,
          url: e.url,
          excerpt: e.description || 'Documentation page',
        } satisfies SearchResult,
      };
    })
    .filter((x): x is { score: number; result: SearchResult } => x !== null)
    .sort((a, b) => a.score - b.score)
    .slice(0, 8)
    .map((x) => x.result);
}

interface PagefindResult {
  data: () => Promise<{
    url: string;
    excerpt: string;
    meta: { title?: string };
  }>;
}
interface Pagefind {
  search: (q: string) => Promise<{ results: PagefindResult[] }>;
}

export default function Search({ placeholder = 'Search' }: SearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selected, setSelected] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pagefindRef = useRef<Pagefind | null>(null);

  async function loadPagefind(): Promise<Pagefind | null> {
    if (pagefindRef.current) return pagefindRef.current;
    if (typeof window === 'undefined') return null;
    const w = window as unknown as { __pagefind?: Pagefind };
    if (w.__pagefind) {
      pagefindRef.current = w.__pagefind;
      return pagefindRef.current;
    }
    try {
      // Resolve the Pagefind bundle relative to the site base so it loads under a
      // GitHub Project Pages `base` (e.g. /diffbook/pagefind/pagefind.js), not just
      // the domain root. BASE_URL may or may not carry a trailing slash, so normalize
      // to exactly one. Read it via a cast since vite/client types aren't in this check config.
      const baseUrl = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
      const pagefindUrl = `${baseUrl.replace(/\/?$/, '/')}pagefind/pagefind.js`;
      const mod = (await import(/* @vite-ignore */ pagefindUrl)) as unknown as Pagefind;
      w.__pagefind = mod;
      pagefindRef.current = mod;
      return mod;
    } catch {
      return null;
    }
  }

  async function runSearch(q: string) {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    // Prefer Pagefind full-text (production) when it yields hits; otherwise fall back to
    // the instant client-side title/heading search (always works, incl. dev).
    const pf = await loadPagefind();
    if (pf) {
      const search = await pf.search(q);
      if (search.results.length > 0) {
        const mapped = await Promise.all(
          search.results.slice(0, 8).map(async (r) => {
            const d = await r.data();
            return {
              title: d.meta.title ?? d.url,
              url: withBase(d.url),
              excerpt: d.excerpt,
            } satisfies SearchResult;
          }),
        );
        setResults(mapped);
        setSelected(0);
        setLoading(false);
        return;
      }
    }
    setResults(clientSearch(q));
    setSelected(0);
    setLoading(false);
  }

  useEffect(() => {
    const handle = setTimeout(() => runSearch(query), 150);
    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function onKeydown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelected((s) => Math.min(s + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelected((s) => Math.max(s - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const hit = results[selected];
      if (hit) window.location.href = hit.url;
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeDialog();
    }
  }

  function openDialog() {
    setOpen(true);
    searchOpen.set(true);
  }
  function closeDialog() {
    setOpen(false);
    searchOpen.set(false);
    setQuery('');
    setResults([]);
    setSelected(0);
  }

  useEffect(() => {
    function onGlobalKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (open) closeDialog();
        else openDialog();
      }
    }
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open]);

  return (
    <>
      {/* Compact navbar trigger: input-group styled as a clickable search button. */}
      <button
        type="button"
        className="w-full cursor-pointer text-left"
        onClick={openDialog}
        aria-label="Open search"
        tabIndex={0}
      >
        <InputGroup className="pointer-events-none h-9 rounded-md transition-colors hover:border-primary/50 hover:bg-accent/50">
          <InputGroupAddon>
            <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="text"
            placeholder={placeholder}
            readOnly
            tabIndex={-1}
            className="cursor-pointer text-sm text-muted-foreground"
          />
          <InputGroupAddon align="inline-end">
            <kbd className="hidden shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
              ⌘K
            </kbd>
          </InputGroupAddon>
        </InputGroup>
      </button>

      {open && (
        // Backdrop
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh] backdrop-blur-sm">
          <button
            type="button"
            className="absolute inset-0 h-full w-full cursor-default"
            aria-label="Close search"
            onClick={closeDialog}
          />
          {/* Centered panel */}
          <div
            className="relative w-full max-w-[640px] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-2xl"
            role="dialog"
            tabIndex={-1}
            aria-modal="true"
            aria-label="Search"
          >
            <div className="border-b px-2 py-1">
              <InputGroup className="rounded-lg border-0 shadow-none ring-0 focus-within:ring-0">
                <InputGroupAddon>
                  <SearchIcon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </InputGroupAddon>
                <InputGroupInput
                  ref={inputRef}
                  type="text"
                  placeholder="Search docs..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={onKeydown}
                  className="py-3 text-sm"
                  nativeInput
                />
                <InputGroupAddon align="inline-end">
                  <kbd className="shrink-0 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    esc
                  </kbd>
                </InputGroupAddon>
              </InputGroup>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {loading ? (
                <p className="p-4 text-sm text-muted-foreground">Searching...</p>
              ) : results.length === 0 && query.trim() ? (
                <p className="p-6 text-center text-sm text-muted-foreground">No results for "{query}".</p>
              ) : results.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">Type to search the docs.</p>
              ) : (
                <ul className="space-y-1">
                  {results.map((result, i) => (
                    <li key={result.url}>
                      <a
                        href={result.url}
                        className={
                          i === selected
                            ? 'block rounded-md px-3 py-2.5 text-sm hover:bg-accent bg-accent'
                            : 'block rounded-md px-3 py-2.5 text-sm hover:bg-accent'
                        }
                        onMouseEnter={() => setSelected(i)}
                      >
                        <span className="font-medium">{result.title}</span>
                        <span
                          className="mt-0.5 block text-xs text-muted-foreground"
                          dangerouslySetInnerHTML={{ __html: result.excerpt }}
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export { Search };
