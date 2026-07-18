// diffbook-ui public API — intentionally small.
//
// The shadcn / Base UI primitives under ./components/ui/* are INTERNAL: the
// components below import them by relative path, and astro-diffbook's vite
// plugin resolves override slots by path (dist/components/<Name>.js), so the
// primitives never need to be part of the public surface. Exporting them here
// would just be extra API to keep stable. Public surface = the override-contract
// components + their prop types, the MDX components, and the framework-neutral lib.

// Framework-neutral lib (cn, nanostores atoms, theme-manager) — usable by override authors.
export * from './lib/utils.js';
export * from './lib/stores.js';
export * from './lib/theme-manager.js';
export { bootScript } from './lib/boot.js';
export { Island, type IslandProps, hydrateIslands, type IslandRegistry } from './lib/island.js';

// MDX components (auto-available in .mdx via the integration's components map).
export { Bookmark, type BookmarkProps, type OgCardData } from './components/Bookmark.js';
export { Manim, type ManimProps } from './components/Manim.js';
export { Chart, type ChartProps, type ChartSeries } from './components/Chart.js';
export { CodeBlockCopy, type CodeBlockCopyProps } from './components/CodeBlockCopy.js';
export { MultiFileCodeBlock, type MultiFileCodeBlockProps, type FileEntry } from './components/MultiFileCodeBlock.js';
export {
  LanguageTabsCodeBlock,
  type LanguageTabsCodeBlockProps,
  type LanguageTab,
} from './components/LanguageTabsCodeBlock.js';
export { Figure, type FigureProps } from './components/Figure.js';
export { Mermaid, type MermaidProps } from './components/Mermaid.js';
export { MultipleChoiceQuestion, type MultipleChoiceQuestionProps } from './components/MultipleChoiceQuestion.js';
export { Notice, type NoticeProps } from './components/Notice.js';
export { PrevNext, type PrevNextProps } from './components/PrevNext.js';
export { NumericQuestion, type NumericQuestionProps } from './components/NumericQuestion.js';
export { QA, type QAProps } from './components/QA.js';
export { Quiz, type Question, type QuizProps } from './components/Quiz.js';
export { SingleChoiceQuestion, type SingleChoiceQuestionProps } from './components/SingleChoiceQuestion.js';
export { YouTube, type YouTubeProps, type Chapter as YouTubeChapter } from './components/YouTube.js';
export { mdxComponents, type MdxComponents } from './mdx-components.js';

// Override-contract components (the slots overridable via .diffbook/components/<Name>.tsx)
// + their prop contracts and shared shapes.
export { default as Navbar, type NavbarProps } from './components/Navbar.js';
export { default as Sidebar, type SidebarProps, type NavNode } from './components/Sidebar.js';
export { default as OnThisPage, type OnThisPageProps, type Heading } from './components/OnThisPage.js';
export { default as Hero, type HeroProps } from './components/Hero.js';
export { default as Card, type CardProps } from './components/Card.js';
export { default as CodeBlock, type CodeBlockProps } from './components/CodeBlock.js';
export { default as Search, type SearchProps, type SearchResult } from './components/Search.js';

// diffbook-owned building blocks used by the components above (not shadcn primitives).
export { default as ThemePicker, type ThemePickerProps } from './components/ThemePicker.js';
export { DiffbookMark, type DiffbookMarkProps } from './components/DiffbookMark.js';
export { Icon, type IconProps } from './components/Icon.js';
