import { ExternalLink, Globe } from 'lucide-react';
import { cn } from '@cloudvoyant/helical-ui';
import {
  bookmarkBodyBase,
  bookmarkCardBase,
  bookmarkDescriptionBase,
  bookmarkFallbackBase,
  bookmarkMetaBase,
  bookmarkThumbnailBase,
  bookmarkTitleBase,
} from './styles';
import type { BookmarkProps } from './types';

export type { BookmarkProps, OgCardData } from './types';

function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function Bookmark({ url, card, className }: BookmarkProps) {
  const domain = getDomain(url);

  if (!card?.title) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={cn(bookmarkFallbackBase, className)}>
        <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="truncate text-sm font-medium">{domain}</span>
      </a>
    );
  }

  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cn(bookmarkCardBase, className)}>
      <div className={bookmarkBodyBase}>
        <span className={bookmarkTitleBase}>{card.title}</span>
        {card.description ? <span className={bookmarkDescriptionBase}>{card.description}</span> : null}
        <span className={bookmarkMetaBase}>
          {card.favicon ? (
            <img src={card.favicon} alt="" className="h-3.5 w-3.5 rounded-sm" loading="lazy" />
          ) : (
            <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{card.siteName ?? domain}</span>
        </span>
      </div>
      {card.image ? (
        <div className={bookmarkThumbnailBase}>
          <img src={card.image} alt={card.title ?? ''} className="h-full w-full object-cover" loading="lazy" />
        </div>
      ) : null}
    </a>
  );
}
