// diffbook-ui public barrel.
// Framework-neutral lib (available now):
export * from './lib/utils.js';
export * from './lib/stores.js';
export * from './lib/theme-manager.js';

// UI primitives (Base UI via shadcn base-nova registry)
export {
  Button,
  buttonVariants,
  type ButtonProps,
  type ButtonVariant,
  type ButtonSize,
} from './components/ui/button.js';
// Export card sub-parts but NOT the primitive `Card` itself — the diffbook `Card`
// component (Phase 3) owns the `Card` name at the barrel level.
export { CardHeader, CardTitle, CardDescription, CardContent, CardAction, CardFooter } from './components/ui/card.js';
export { Input, type InputProps } from './components/ui/input.js';
export {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
  InputGroupInput,
  InputGroupTextarea,
} from './components/ui/input-group.js';
export { Textarea, type TextareaProps } from './components/ui/textarea.js';
export { ScrollArea, ScrollBar } from './components/ui/scroll-area.js';
export { Separator } from './components/ui/separator.js';
export { Sheet, type SheetProps } from './components/ui/sheet.js';
export { Alert, AlertTitle, AlertDescription, AlertAction, alertVariants } from './components/ui/alert.js';
export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from './components/ui/dialog.js';

// Simple components
export { DiffbookMark, type DiffbookMarkProps } from './components/DiffbookMark.js';
export { Icon, type IconProps } from './components/Icon.js';

// MDX components
export { Notice, type NoticeProps } from './components/Notice.js';
export { mdxComponents, type MdxComponents } from './mdx-components.js';

// ---- interactive app components (Phase 3) ----
export { default as Navbar } from './components/Navbar.js';
export type { NavbarProps } from './components/Navbar.js';
export { default as Sidebar } from './components/Sidebar.js';
export type { SidebarProps, NavNode } from './components/Sidebar.js';
export { default as TableOfContent } from './components/TableOfContent.js';
export type { TableOfContentProps, Heading } from './components/TableOfContent.js';
export { default as Hero } from './components/Hero.js';
export type { HeroProps } from './components/Hero.js';
export { default as Card } from './components/Card.js';
export type { CardProps } from './components/Card.js';
export { default as CodeBlock } from './components/CodeBlock.js';
export type { CodeBlockProps } from './components/CodeBlock.js';
export { default as Search } from './components/Search.js';
export type { SearchProps, SearchResult } from './components/Search.js';
export { default as ThemePicker } from './components/ThemePicker.js';
export type { ThemePickerProps } from './components/ThemePicker.js';
