// diffbook-ui public barrel.
// Framework-neutral lib (available now):
export * from './lib/utils.js';
export * from './lib/stores.js';
export * from './lib/theme-manager.js';

// UI primitives (canonical shadcn/ui React)
export {
  Button,
  buttonVariants,
  type ButtonProps,
  type ButtonVariant,
  type ButtonSize,
} from './components/ui/button.js';
export { Card, CardHeader, CardTitle, CardDescription, CardContent } from './components/ui/card.js';
export { Input, type InputProps } from './components/ui/input.js';
export { ScrollArea, ScrollBar } from './components/ui/scroll-area.js';
export { Separator } from './components/ui/separator.js';
export { Sheet, type SheetProps } from './components/ui/sheet.js';
export { Alert, AlertTitle, AlertDescription, alertVariants } from './components/ui/alert.js';

// Simple components
export { DiffbookMark, type DiffbookMarkProps } from './components/DiffbookMark.js';
export { Icon, type IconProps } from './components/Icon.js';

// MDX components
export { Notice, type NoticeProps } from './components/Notice.js';
export { mdxComponents, type MdxComponents } from './mdx-components.js';
