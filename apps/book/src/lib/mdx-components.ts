import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { Figure as HelicalFigure, Notice as HelicalNotice } from '@cloudvoyant/helical-svelte';
import { revealContentBase, revealRootBase, revealTriggerBase } from '@cloudvoyant/helical-ui';
import { Bookmark as UiBookmark, type OgCardData } from '@diffbook/ui';
import { escapeAttr, escapeHtml, rawHtml, renderChildren, type JsxChild, type RawHtml } from './mdx-jsx-runtime';

function getOgCard(url: string): OgCardData | undefined {
  const map = (globalThis as { __DIFFBOOK_OG__?: Record<string, OgCardData> }).__DIFFBOOK_OG__;
  return map?.[url];
}

function islandPlaceholder(name: string, props: Record<string, unknown>, innerHtml: string): RawHtml {
  const serialized = JSON.stringify(props ?? {});
  return rawHtml(
    `<div data-diffbook-island="${escapeAttr(name)}" data-diffbook-props="${escapeAttr(serialized)}" class="not-prose">${innerHtml}</div>`,
  );
}

function Bookmark(props: { url: string }): RawHtml {
  const { body } = render(UiBookmark, {
    props: {
      url: props.url,
      card: getOgCard(props.url),
    },
  });
  return rawHtml(body);
}

function Notice(props: {
  variant?: 'info' | 'success' | 'warning' | 'error' | 'none';
  title?: string;
  class?: string;
  className?: string;
  children?: JsxChild;
}): RawHtml {
  const innerHtml = renderChildren(props.children);
  const childrenSnippet = innerHtml
    ? createRawSnippet(() => ({
        render: () => `<div class="contents">${innerHtml}</div>`,
      }))
    : undefined;
  const { body } = render(HelicalNotice, {
    props: {
      variant: props.variant,
      title: props.title,
      class: props.class ?? props.className,
      children: childrenSnippet,
    },
  });
  return rawHtml(body);
}

function Figure(props: {
  src?: string;
  alt?: string;
  caption?: string;
  credit?: string;
  class?: string;
  className?: string;
}): RawHtml {
  const { body } = render(HelicalFigure, {
    props: {
      src: props.src,
      alt: props.alt,
      caption: props.caption,
      class: props.class ?? props.className,
    },
  });
  return rawHtml(body);
}

function Mermaid(props: { code: string }): RawHtml {
  return rawHtml(
    `<div data-mermaid-code="${escapeAttr(JSON.stringify(props.code))}" class="not-prose my-4 overflow-x-auto rounded-lg border p-4"><pre class="m-0 text-xs text-muted-foreground">${escapeHtml(props.code)}</pre></div>`,
  );
}

function QA(props: { question: string; children?: JsxChild }): RawHtml {
  const innerHtml = renderChildren(props.children);
  return rawHtml(
    `<details class="group ${escapeAttr(revealRootBase)}"><summary class="${escapeAttr(revealTriggerBase)} list-none [&amp;::-webkit-details-marker]:hidden"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-90"><path d="m9 18 6-6-6-6"></path></svg><span>${escapeHtml(props.question)}</span></summary><div class="prose dark:prose-invert ${escapeAttr(revealContentBase)}">${innerHtml}</div></details>`,
  );
}

function Chart(props: Record<string, unknown>): RawHtml {
  const normalizedProps =
    props.type === 'pie' && props.nameKey === undefined && typeof props.xKey === 'string'
      ? { ...props, nameKey: props.xKey }
      : props;
  return islandPlaceholder(
    'Chart',
    normalizedProps,
    '<div class="my-4 flex h-64 items-center justify-center rounded-lg border bg-muted/40 text-sm text-muted-foreground">Loading chart…</div>',
  );
}

function YoutubeVideo(props: {
  id?: string;
  url?: string;
  title?: string;
  description?: string;
  chapters?: { t: number; label: string }[];
  poster?: string;
}): RawHtml {
  return islandPlaceholder(
    'YoutubeVideo',
    props,
    `<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">${escapeHtml(props.title ?? 'Loading video…')}</div>`,
  );
}

function CodeBlockCopy(props: {
  code: string;
  language?: string;
  filename?: string;
  title?: string;
  showLineNumbers?: boolean;
}): RawHtml {
  return islandPlaceholder(
    'CodeBlockCopy',
    props,
    `<pre class="my-4 overflow-x-auto rounded-lg border bg-muted/40 p-4 text-xs"><code>${escapeHtml(props.code)}</code></pre>`,
  );
}

function MultiFileCodeBlock(props: Record<string, unknown>): RawHtml {
  return islandPlaceholder(
    'MultiFileCodeBlock',
    props,
    '<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading code files…</div>',
  );
}

function LanguageTabsCodeBlock(props: Record<string, unknown>): RawHtml {
  return islandPlaceholder(
    'LanguageTabsCodeBlock',
    props,
    '<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading code tabs…</div>',
  );
}

function Quiz(props: Record<string, unknown>): RawHtml {
  return islandPlaceholder(
    'Quiz',
    props,
    '<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading quiz…</div>',
  );
}

function SingleChoiceQuestion(props: Record<string, unknown>): RawHtml {
  return islandPlaceholder(
    'SingleChoiceQuestion',
    props,
    '<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading question…</div>',
  );
}

function MultipleChoiceQuestion(props: Record<string, unknown>): RawHtml {
  return islandPlaceholder(
    'MultipleChoiceQuestion',
    props,
    '<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading question…</div>',
  );
}

function NumericQuestion(props: Record<string, unknown>): RawHtml {
  return islandPlaceholder(
    'NumericQuestion',
    props,
    '<div class="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading question…</div>',
  );
}

export const mdxComponents = {
  Bookmark,
  Chart,
  CodeBlockCopy,
  Figure,
  LanguageTabsCodeBlock,
  Mermaid,
  MultiFileCodeBlock,
  MultipleChoiceQuestion,
  Notice,
  NumericQuestion,
  QA,
  Quiz,
  SingleChoiceQuestion,
  YoutubeVideo,
  YouTube: YoutubeVideo,
} as const;

export type MdxComponents = typeof mdxComponents;
