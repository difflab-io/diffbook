import { Link } from '@tanstack/react-router';
import type { RegisteredBook } from 'diffbook-core';
import { BookNavbar } from './book-navbar';
import { SettingsDialog } from './settings-dialog';
import { useScrolled } from '../lib/use-scrolled';

/**
 * Home page in registry (`up`) mode: the reader's library — a bookshelf grid of
 * every registered book. Distinct from the registry *data* (`getCatalog`); this
 * is the UI surface for it.
 */
export function Library({ books }: { books: RegisteredBook[] }) {
  const scrolled = useScrolled();

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className={`db-topnav sticky top-0 z-40 border-b bg-background transition-colors${scrolled ? '' : ' border-transparent'}`}
      >
        <BookNavbar title="diffbook" nav={[]} showMenu={false} homeLink="/" appearanceControl={<SettingsDialog />} />
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
        <h1 className="mb-8 text-2xl font-bold tracking-tight">Your library</h1>
        {books.length ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
            {books.map((book) => (
              <Link
                key={book.slug}
                to="/$bookSlug"
                params={{ bookSlug: book.slug }}
                className="group flex flex-col gap-2"
              >
                <div className="flex aspect-[2/3] w-full flex-col items-center justify-center bg-gradient-to-b from-secondary to-accent p-4 text-center shadow-lg transition-shadow group-hover:shadow-xl">
                  <span className="text-sm font-bold leading-snug tracking-tight text-secondary-foreground">
                    {book.title}
                  </span>
                </div>
                <p className="truncate text-center text-sm font-medium">{book.title}</p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
            No books registered. Run <code>diffbook add &lt;directory&gt;</code> to add one.
          </p>
        )}
      </main>

      <footer className="mt-auto px-4 pb-6 pt-12 text-center text-xs text-muted-foreground">
        <p>Copyright © 2025 Cloudvoyant</p>
      </footer>
    </div>
  );
}
