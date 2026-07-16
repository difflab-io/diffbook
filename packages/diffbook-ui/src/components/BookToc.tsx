// packages/diffbook-ui/src/components/BookToc.tsx
//
// A printed-book-style table of contents for the landing page.
// Lists chapters (nested-dir groups or standalone pages), their pages,
// and each page's headings as navigable anchor links.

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

export interface BookTocProps {
  chapters: BookChapter[];
}

export default function BookToc({ chapters }: BookTocProps) {
  if (chapters.length === 0) return null;

  return (
    <section className="not-prose mx-auto w-full max-w-5xl px-4 py-8 sm:py-12">
      <h2 className="mb-8 text-center text-2xl font-bold tracking-tight sm:text-3xl">
        Table of Contents
      </h2>

      <div className="columns-1 gap-8 md:columns-2">
        {chapters.map((chapter, ci) => (
          <div
            key={chapter.label}
            className="mb-8 break-inside-avoid-column"
          >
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

            {/* Page list */}
            <ol className="space-y-3 pl-0">
              {chapter.pages.map((page) => (
                <li key={page.href} className="list-none">
                  <a
                    href={page.href}
                    className="text-sm font-medium text-foreground no-underline transition-colors hover:text-primary"
                  >
                    {page.title}
                  </a>

                  {/* Headings within the page */}
                  {page.headings.length > 0 && (
                    <ul className="mt-1 space-y-0.5 pl-4">
                      {page.headings.map((heading) => (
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
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

export { BookToc };
