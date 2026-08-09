// packages/diffbook-ui/src/components/Hero.tsx
import type { ReactNode } from 'react';
import { Button } from './ui/button.js';

export interface HeroProps {
  title: string;
  tagline?: string;
  cover?: string;
  actions?: { text: string; link: string }[];
  layout?: 'full' | 'meta';
  /** Rendered beneath the title/tagline/actions in the meta column (full layout). */
  children?: ReactNode;
}

function MetaBlock({ title, tagline, actions = [] }: Omit<HeroProps, 'cover' | 'layout'>) {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">{title}</h1>
      {tagline && <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{tagline}</p>}
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {actions.map((action, i) => (
            <Button
              key={action.link}
              render={<a href={action.link} />}
              variant={i === 0 ? 'default' : 'outline'}
              size="lg"
              className="rounded-lg px-5 no-underline"
            >
              {action.text}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Hero({ title, tagline, cover, actions = [], layout = 'full', children }: HeroProps) {
  if (layout === 'meta') {
    return (
      <section className="not-prose px-4 py-8">
        <MetaBlock title={title} tagline={tagline} actions={actions} />
      </section>
    );
  }

  // layout === 'full': cover left, meta right. Without a cover image the slot
  // falls back to a theme-tinted gradient panel (secondary → accent, top to
  // bottom) carrying the book title.
  return (
    <section className="not-prose px-4 py-12 sm:py-16">
      <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[auto_1fr] md:items-start md:text-left">
        <div className="mx-auto md:mx-0">
          {cover ? (
            <img src={cover} alt="" className="aspect-[2/3] w-full max-w-[15rem] object-cover shadow-xl" />
          ) : (
            <div
              aria-hidden="true"
              className="flex aspect-[2/3] w-60 flex-col items-center justify-center bg-gradient-to-b from-secondary to-accent p-6 text-center shadow-xl"
            >
              <span className="text-xl leading-snug font-bold tracking-tight text-secondary-foreground">{title}</span>
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          <MetaBlock title={title} tagline={tagline} actions={actions} />
          {children}
        </div>
      </div>
    </section>
  );
}

export { Hero };
