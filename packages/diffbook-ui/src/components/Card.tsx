// packages/diffbook-ui/src/components/Card.tsx
import { Card as UICard, CardHeader, CardTitle, CardDescription } from './ui/card.js';
import Icon from './Icon.js';

export interface CardProps {
  title: string;
  href?: string;
  description?: string;
  icon?: string;
}

export default function DiffbookCard({ title, href, description, icon }: CardProps) {
  const body = (
    <CardHeader className="gap-1.5">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <CardTitle className="min-w-0 truncate text-base">{title}</CardTitle>
      </div>
      {description && <CardDescription className="truncate">{description}</CardDescription>}
    </CardHeader>
  );

  if (href) {
    return (
      <a href={href} className="block h-full no-underline">
        <UICard className="h-full transition-colors hover:border-primary">{body}</UICard>
      </a>
    );
  }

  return <UICard className="h-full">{body}</UICard>;
}

export { DiffbookCard as Card };
