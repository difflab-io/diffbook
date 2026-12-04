import { useEffect, useMemo, useState } from 'react';
import { cn } from '@cloudvoyant/helical-ui';
import { tocLinkActiveBase, tocLinkBase, tocListBase, tocNavBase, tocTitleBase } from './styles';
import type { TableOfContentsProps } from './types';

export type { TableOfContentsProps, TocItem } from './types';

export function TableOfContents({ items, title = 'On this page', className }: TableOfContentsProps) {
  const visible = useMemo(() => items.filter((item) => item.depth >= 2 && item.depth <= 3), [items]);
  const [current, setCurrent] = useState(() => visible[0]?.value ?? '');

  useEffect(() => {
    const OFFSET = 120;
    let raf = 0;

    const compute = () => {
      raf = 0;
      if (visible.length === 0) return;
      const last = visible[visible.length - 1];
      const scrollEl = document.documentElement;
      const atBottom = window.innerHeight + window.scrollY >= scrollEl.scrollHeight - 2;
      if (atBottom && last) {
        setCurrent(last.value);
        return;
      }
      let active = visible[0]?.value ?? '';
      for (const item of visible) {
        const el = document.getElementById(item.value);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= OFFSET) active = item.value;
        else break;
      }
      setCurrent(active);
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
  }, [visible]);

  if (visible.length === 0) return null;

  return (
    <nav aria-label="Table of contents" className={cn(tocNavBase, className)}>
      <p className={tocTitleBase}>{title}</p>
      <ul className={tocListBase}>
        {visible.map((item) => {
          const isCurrent = current === item.value;
          return (
            <li key={item.value}>
              <a
                href={`#${item.value}`}
                aria-current={isCurrent ? 'location' : undefined}
                className={cn(tocLinkBase, isCurrent && tocLinkActiveBase)}
                style={{
                  borderLeftColor: isCurrent ? 'var(--primary)' : 'transparent',
                  paddingLeft: `${0.75 + (item.depth - 2) * 0.75}rem`,
                }}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
