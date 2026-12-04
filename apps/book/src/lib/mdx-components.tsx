import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { Figure, Notice } from '@cloudvoyant/helical-react';
import { revealContentBase, revealRootBase, revealTriggerBase } from '@cloudvoyant/helical-ui';
import { Bookmark as UiBookmark, type OgCardData } from '@diffbook/ui';
import { Island } from './island';

function getOgCard(url: string): OgCardData | undefined {
  const map = (globalThis as { __DIFFBOOK_OG__?: Record<string, OgCardData> }).__DIFFBOOK_OG__;
  return map?.[url];
}

function Bookmark({ url }: { url: string }) {
  return <UiBookmark url={url} card={getOgCard(url)} />;
}

function Mermaid({ code }: { code: string }) {
  return (
    <div data-mermaid-code={JSON.stringify(code)} className="not-prose my-4 overflow-x-auto rounded-lg border p-4">
      <pre className="m-0 text-xs text-muted-foreground">{code}</pre>
    </div>
  );
}

function QA({ question, children }: { question: string; children?: ReactNode }) {
  return (
    <details className={`group ${revealRootBase}`}>
      <summary className={`${revealTriggerBase} list-none [&::-webkit-details-marker]:hidden`}>
        <ChevronRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-90"
        />
        <span>{question}</span>
      </summary>
      <div className={`prose dark:prose-invert ${revealContentBase}`}>{children}</div>
    </details>
  );
}

function Chart(props: Record<string, unknown>) {
  return (
    <Island name="Chart" props={props}>
      <div className="my-4 flex h-64 items-center justify-center rounded-lg border bg-muted/40 text-sm text-muted-foreground">
        Loading chart…
      </div>
    </Island>
  );
}

function Manim(props: { scene: string; width?: number; height?: number; caption?: string }) {
  const width = props.width ?? 800;
  const height = props.height ?? 450;
  return (
    <Island name="Manim" props={props}>
      <figure className="my-4">
        <div
          className="flex w-full items-center justify-center rounded-lg border bg-muted/40 text-sm text-muted-foreground"
          style={{ aspectRatio: `${width} / ${height}` }}
        >
          Loading animation…
        </div>
        {props.caption ? (
          <figcaption className="mt-2 text-center text-sm text-muted-foreground">{props.caption}</figcaption>
        ) : null}
      </figure>
    </Island>
  );
}

function YoutubeVideo(props: {
  id?: string;
  url?: string;
  title?: string;
  description?: string;
  chapters?: { t: number; label: string }[];
  poster?: string;
}) {
  return (
    <Island name="YoutubeVideo" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">
        {props.title ?? 'Loading video…'}
      </div>
    </Island>
  );
}

function CodeBlockCopy(props: { code: string; language?: string; filename?: string; title?: string }) {
  return (
    <Island name="CodeBlockCopy" props={props}>
      <pre className="my-4 overflow-x-auto rounded-lg border bg-muted/40 p-4 text-xs">
        <code>{props.code}</code>
      </pre>
    </Island>
  );
}

function MultiFileCodeBlock(props: Record<string, unknown>) {
  return (
    <Island name="MultiFileCodeBlock" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading code files…</div>
    </Island>
  );
}

function LanguageTabsCodeBlock(props: Record<string, unknown>) {
  return (
    <Island name="LanguageTabsCodeBlock" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading code tabs…</div>
    </Island>
  );
}

function Quiz(props: Record<string, unknown>) {
  return (
    <Island name="Quiz" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading quiz…</div>
    </Island>
  );
}

function SingleChoiceQuestion(props: Record<string, unknown>) {
  return (
    <Island name="SingleChoiceQuestion" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading question…</div>
    </Island>
  );
}

function MultipleChoiceQuestion(props: Record<string, unknown>) {
  return (
    <Island name="MultipleChoiceQuestion" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading question…</div>
    </Island>
  );
}

function NumericQuestion(props: Record<string, unknown>) {
  return (
    <Island name="NumericQuestion" props={props}>
      <div className="my-4 rounded-lg border bg-muted/40 p-4 text-sm text-muted-foreground">Loading question…</div>
    </Island>
  );
}

export const mdxComponents = {
  Bookmark,
  Chart,
  CodeBlockCopy,
  Figure,
  LanguageTabsCodeBlock,
  Manim,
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
