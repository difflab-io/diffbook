// packages/diffbook-ui/src/components/Hero.tsx
import { Button } from './ui/button.js';

export interface HeroProps {
  title: string;
  tagline?: string;
  cover?: string;
  actions?: { text: string; link: string }[];
  layout?: 'full' | 'meta';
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

export default function Hero({ title, tagline, cover, actions = [], layout = 'full' }: HeroProps) {
  if (layout === 'meta') {
    return (
      <section className="not-prose px-4 py-8">
        <MetaBlock title={title} tagline={tagline} actions={actions} />
      </section>
    );
  }

  // layout === 'full': optional cover image left, meta right
  return (
    <section className="not-prose px-4 py-12 sm:py-16">
      <div
        className={[
          'mx-auto grid max-w-4xl items-center gap-8 md:items-start md:text-left',
          cover ? 'md:grid-cols-[auto_1fr]' : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {cover && (
          <div className="mx-auto md:mx-0">
            <img
              src={cover}
              alt=""
              className="aspect-[2/3] w-full max-w-[15rem] rounded-lg object-cover shadow-xl ring-1 ring-black/10"
            />
          </div>
        )}
        <MetaBlock title={title} tagline={tagline} actions={actions} />
      </div>
    </section>
  );
}

export { Hero };
