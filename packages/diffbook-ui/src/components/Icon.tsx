import * as React from 'react';
import {
  Book,
  BookOpen,
  FileText,
  Settings,
  SlidersHorizontal,
  Rocket,
  Code,
  Terminal,
  Puzzle,
  Layers,
  Palette,
  Zap,
  Wrench,
  Package,
  History,
  type LucideIcon,
} from 'lucide-react';

export interface IconProps {
  /** A curated lucide name (e.g. "book"), raw `<svg…>` markup, or a CSS class (e.g. "i-carbon-book"). */
  name?: string;
  className?: string;
}

// Curated map of common lucide icons keyed by short name.
const icons: Record<string, LucideIcon> = {
  book: Book,
  'book-open': BookOpen,
  'file-text': FileText,
  settings: Settings,
  config: SlidersHorizontal,
  sliders: SlidersHorizontal,
  rocket: Rocket,
  code: Code,
  terminal: Terminal,
  cli: Terminal,
  puzzle: Puzzle,
  components: Puzzle,
  layers: Layers,
  palette: Palette,
  theming: Palette,
  zap: Zap,
  wrench: Wrench,
  package: Package,
  history: History,
  changelog: History,
};

function Icon({ name, className = 'h-5 w-5' }: IconProps) {
  const isRawSvg = !!name && name.trim().startsWith('<svg');
  const isCssClass = !!name && !isRawSvg && (name.includes(' ') || name.includes('-')) && !icons[name];
  const LucideComp: LucideIcon = (name && icons[name]) || FileText;

  if (isRawSvg) {
    return <span className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: name! }} />;
  }

  if (isCssClass) {
    return <i className={`${name} ${className}`} aria-hidden="true" />;
  }

  return <LucideComp className={className} aria-hidden="true" />;
}

export { Icon };
export default Icon;
