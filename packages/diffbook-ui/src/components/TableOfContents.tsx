// packages/diffbook-ui/src/components/TableOfContents.tsx
//
// A printed-book-style table of contents for the landing page.
// Single-column layout with sequential page numbers and dot leaders.

import { cn } from '../lib/utils.js';

export interface BookHeading {
  depth: number;
  text: string;
  slug: string;
}

export interface BookPage {
  title: string;
  href: string;
  headings: BookHeading[];
}

export interface BookChapter {
  label: string;
  link?: string;
  pages: BookPage[];
}

export interface TableOfContentsProps {
  chapters: BookChapter[];
  depth?: number;
}

export default function TableOfContents({ chapters, depth = 1 }: TableOfContentsProps) {
  if (chapters.length === 0) return null;

  // Running page counter across all chapters
  let pageNum = 0;

  return (
    <section className="not-prose mx-auto w-full max-w-3xl py-8 sm:py-12">
      <h2 className="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl">Table of Contents</h2>

      <div className="space-y-6">
        {chapters.map((chapter, ci) => {
          return (
            <div key={chapter.label}>
              {/* Chapter heading */}
              <div className="mb-3 border-b border-border pb-2">
                <h3 className="text-lg font-semibold text-foreground">
                  <span className="mr-2 text-muted-foreground">{ci + 1}.</span>
                  {chapter.link ? (
                    <a
                      href={chapter.link}
                      className="text-foreground no-underline transition-colors hover:text-primary"
                    >
                      {chapter.label}
                    </a>
                  ) : (
                    chapter.label
                  )}
                </h3>
              </div>

              {/* Page list with page numbers and dot leaders */}
              <ol className="space-y-1 pl-0">
                {chapter.pages.map((page) => {
                  pageNum++;
                  const currentPageNum = pageNum;
                  const visibleHeadings = depth >= 2 ? page.headings.filter((h) => h.depth <= depth) : [];

                  return (
                    <li key={page.href} className="list-none">
                      {/* Page row: title ... page number */}
                      <div className="flex items-baseline">
                        <a
                          href={page.href}
                          className="shrink-0 text-sm font-medium text-foreground no-underline transition-colors hover:text-primary"
                        >
                          {page.title}
                        </a>
                        <span className="mx-2 min-w-0 flex-1 translate-y-[-2px] border-b border-dotted border-border" />
                        <span className="shrink-0 tabular-nums text-sm text-muted-foreground">{currentPageNum}</span>
                      </div>

                      {/* Sub-headings (depth >= 2) */}
                      {visibleHeadings.length > 0 && (
                        <ul className="mt-0.5 space-y-0.5 pl-5">
                          {visibleHeadings.map((heading) => (
                            <li key={heading.slug} className="list-none">
                              <a
                                href={`${page.href}#${heading.slug}`}
                                className={cn(
                                  'text-xs text-muted-foreground no-underline transition-colors hover:text-foreground',
                                  heading.depth >= 3 && 'pl-3',
                                )}
                              >
                                {heading.text}
                              </a>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export { TableOfContents };
