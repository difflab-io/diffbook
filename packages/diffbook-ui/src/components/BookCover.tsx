// packages/diffbook-ui/src/components/BookCover.tsx
//
// A book-cover visual for the landing page. Shows either a provided cover image
// or a generated fallback with the title on a themed gradient.

export interface BookCoverProps {
  cover?: string;
  title: string;
  author?: string;
  className?: string;
}

export function BookCover({ cover, title, author, className }: BookCoverProps) {
  return (
    <div
      className={[
        'not-prose relative aspect-[2/3] w-full max-w-[15rem] overflow-hidden rounded-l-sm rounded-r-lg shadow-xl ring-1 ring-black/10',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {/* Book spine: a thin vertical strip on the left edge */}
      <div className="absolute inset-y-0 left-0 z-10 w-2 bg-black/15">
        <div className="absolute inset-y-0 right-0 w-px bg-white/20" />
      </div>

      {cover ? (
        <>
          <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
          {author && (
            <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 to-transparent px-4 pb-3 pt-6">
              <span className="block text-center text-xs text-white/90">by {author}</span>
            </div>
          )}
        </>
      ) : (
        /* Generated fallback cover */
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[var(--primary)] to-[var(--accent,var(--primary))] p-6 text-[var(--primary-foreground)]">
          <span className="text-balance px-5 text-center text-xl font-bold leading-snug">{title}</span>
          <div className="mt-3 h-px w-12 bg-current opacity-40" />
          {author && <span className="mt-4 text-center text-xs opacity-70">by {author}</span>}
        </div>
      )}
    </div>
  );
}

export default BookCover;
