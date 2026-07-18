// packages/diffbook-ui/src/components/PrevNext.tsx
//
// Previous / Next navigation links rendered at the end of every doc page.
// Styled as bordered card-like links with muted directional labels.

export interface PrevNextProps {
  prev?: { title: string; href: string };
  next?: { title: string; href: string };
}

export function PrevNext({ prev, next }: PrevNextProps) {
  if (!prev && !next) return null;

  return (
    <nav
      className="not-prose mt-8 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between"
      aria-label="Previous and next pages"
    >
      {prev ? (
        <a
          href={prev.href}
          className="group flex min-w-0 flex-1 flex-col rounded-lg border border-border px-4 py-3 no-underline transition-colors hover:border-primary"
        >
          <span className="text-xs font-medium text-muted-foreground">Previous</span>
          <span className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
            &larr; {prev.title}
          </span>
        </a>
      ) : (
        <span className="flex-1" />
      )}
      {next ? (
        <a
          href={next.href}
          className="group flex min-w-0 flex-1 flex-col items-end rounded-lg border border-border px-4 py-3 text-right no-underline transition-colors hover:border-primary"
        >
          <span className="text-xs font-medium text-muted-foreground">Next</span>
          <span className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
            {next.title} &rarr;
          </span>
        </a>
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  );
}

export default PrevNext;
