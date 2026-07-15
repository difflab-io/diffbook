// packages/diffbook-ui/src/components/TableOfContent.tsx
import { useEffect, useMemo } from 'react';
import { useStore } from '@nanostores/react';
import { activeHeading } from '../lib/stores.js';
import { cn } from '../lib/utils.js';

export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface TableOfContentProps {
  headings: Heading[];
  activeSlug?: string;
}

export default function TableOfContent({ headings, activeSlug }: TableOfContentProps) {
  const activeHeadingValue = useStore(activeHeading);
  const current = activeHeadingValue || activeSlug || '';

  // NOTE: intentionally inlined (mirrors headingsToToc's 2–3 depth range). The
  // headingsToToc helper lives in the package's content model, which also
  // exports the Node-only content loader — importing it into this client
  // island pulls node:url/@effect/platform into the browser bundle and breaks
  // the client build. Server-side callers (e.g. [...slug].astro) use the helper.
  const visible = useMemo(() => headings.filter((h) => h.depth >= 2 && h.depth <= 3), [headings]);

  useEffect(() => {
    if (activeSlug && !activeHeading.get()) activeHeading.set(activeSlug);

    // Scroll-position based active tracking: the active heading is the last one
    // whose top has scrolled above a small offset. At the very bottom of the page
    // the final heading always wins, so the tail of the TOC highlights even when
    // the last section is short (an IntersectionObserver can't reach it there).
    const OFFSET = 120;
    let raf = 0;
    const compute = () => {
      raf = 0;
      if (visible.length === 0) return;
      const last = visible[visible.length - 1];
      const scrollEl = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= scrollEl.scrollHeight - 2;
      if (atBottom) {
        if (last) activeHeading.set(last.slug);
        return;
      }
      let active = visible[0]?.slug ?? '';
      for (const h of visible) {
        const el = document.getElementById(h.slug);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= OFFSET) active = h.slug;
        else break;
      }
      activeHeading.set(active);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [visible, activeSlug]);

  if (visible.length === 0) return null;

  return (
    <nav aria-label="Table of contents" className="text-sm">
      <p className="mb-2 font-semibold">On this page</p>
      {/* The `<ul>` left border is the continuous rail; each item overlays a 2px
          border segment (via -ml-px) whose color is primary only when active, so it
          appears to slide to the active heading as the border-color transitions. */}
      <ul className="border-l border-border">
        {visible.map((heading) => (
          <li key={heading.slug}>
            <a
              href={`#${heading.slug}`}
              className={cn(
                '-ml-px block border-l-2 py-1 text-muted-foreground transition-colors hover:text-foreground',
                current === heading.slug && 'text-primary',
                current === heading.slug && 'font-medium',
              )}
              style={{
                borderLeftColor: current === heading.slug ? 'var(--primary)' : 'transparent',
                paddingLeft: `${0.75 + (heading.depth - 2) * 0.75}rem`,
              }}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export { TableOfContent };
