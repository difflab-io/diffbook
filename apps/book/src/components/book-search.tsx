import { useState } from 'react';
import { Search, X } from 'lucide-react';
import type { SearchResult } from '../server/search';

interface BookSearchProps {
  action: string;
  query: string;
  results: SearchResult[];
  unavailable?: string;
  /** True while results are being computed (static export ranks client-side). */
  pending?: boolean;
}

export function BookSearch({ action, query, results, unavailable, pending }: BookSearchProps) {
  const [value, setValue] = useState(query);

  function clear() {
    setValue('');
    // Match the form's plain-GET navigation so the URL, results, and input all reset.
    window.location.assign(action);
  }

  return (
    <section className="mx-auto max-w-3xl">
      <form action={action} className="flex gap-2">
        <label className="sr-only" htmlFor="book-search">
          Search this book
        </label>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            autoFocus
            className="h-10 w-full rounded-md border bg-background py-2 pr-9 pl-9 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            id="book-search"
            name="q"
            onChange={(event) => setValue(event.target.value)}
            placeholder="Search this book"
            type="search"
            value={value}
          />
          {value && (
            <button
              aria-label="Clear search"
              className="absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              onClick={clear}
              type="button"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          type="submit"
        >
          Search
        </button>
      </form>

      {pending && <p className="mt-6 text-sm text-muted-foreground">Searching…</p>}

      {!pending && !query && (
        <p className="mt-6 text-sm text-muted-foreground">Type a query and press Enter to search this book.</p>
      )}

      {!pending && query && unavailable && (
        <p className="mt-6 rounded-md border p-4 text-sm text-muted-foreground">{unavailable}</p>
      )}

      {!pending && query && !unavailable && results.length === 0 && (
        <p className="mt-6 text-sm text-muted-foreground">No results for &ldquo;{query}&rdquo;.</p>
      )}

      {!pending && results.length > 0 && (
        <ol className="not-prose mt-6 divide-y border-y text-sm">
          {results.map((result) => (
            <li key={result.href}>
              <a href={result.href} className="block py-2.5 transition-colors hover:text-primary">
                <h2 className="font-medium">{result.title}</h2>
                {result.snippet && <p className="mt-0.5 text-muted-foreground">{result.snippet}</p>}
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
