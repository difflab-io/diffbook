// packages/diffbook-ui/src/components/BookCover.tsx
//
// A book-cover visual for the landing page. Shows either a provided cover image
// or a generated fallback with the title on a themed gradient.

export interface BookCoverProps {
  cover?: string;
  title: string;
  className?: string;
}

export function BookCover({ cover, title, className }: BookCoverProps) {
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
        <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        /* Generated fallback cover */
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[var(--primary)] to-[var(--accent,var(--primary))] p-6 text-[var(--primary-foreground)]">
          <span className="text-balance px-5 text-center text-xl font-bold leading-snug">{title}</span>
          <div className="mt-3 h-px w-12 bg-current opacity-40" />
        </div>
      )}
    </div>
  );
}

export default BookCover;
