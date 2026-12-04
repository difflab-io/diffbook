export interface OgCardData {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  favicon?: string;
}

export interface BookmarkProps {
  url: string;
  card?: OgCardData;
  className?: string;
}
