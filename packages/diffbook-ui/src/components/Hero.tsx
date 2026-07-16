// packages/diffbook-ui/src/components/Hero.tsx
import { Button } from './ui/button.js';

export interface HeroProps {
  title: string;
  tagline?: string;
  cover?: string;
  actions?: { text: string; link: string }[];
}

export default function Hero({ title, tagline, cover, actions = [] }: HeroProps) {
  return (
    <section className="not-prose flex flex-col items-center gap-6 px-4 py-12 text-center sm:py-16">
      {cover && <img src={cover} alt="" className="mb-4 h-20 w-auto sm:h-24" />}
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">{title}</h1>
      {tagline && <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{tagline}</p>}
      {actions.length > 0 && (
        <div className="flex flex-wrap justify-center gap-3">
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
    </section>
  );
}

export { Hero };
