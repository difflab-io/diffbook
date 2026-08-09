'use client';

import { codeToHtml } from 'shiki/bundle/full';
import type { BundledLanguage } from 'shiki/bundle/full';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { useEffect, useState } from 'react';

import { cn } from '../../lib/utils.js';
import { Button } from './button.js';

// -- Styles --
// Injected once at runtime — ships as a single self-contained file with no
// modifications to globals.css required.

// The `.db-cb` wrapper scopes every rule to these islands so nothing leaks into
// the fenced ```-block path — and, crucially, so the prose
// `:where(pre)` rule in globals.css (border + border-radius) does NOT draw a
// stray rounded box on the INNER <pre>; only the outer card is rounded.
//
// Theme-awareness mirrors the fenced-code mechanism exactly: Shiki
// emits the light colors/background inline plus `--shiki-dark*` CSS variables,
// and the `:root.dark` rules below swap BOTH token color and background to the
// dark palette.
const CB_STYLES = `
.db-cb pre.shiki{margin:0!important;border:0!important;border-radius:0!important;background:transparent!important}
.db-cb pre.shiki code{border:0!important;border-radius:0!important;background:transparent!important;padding:0!important}
:root.dark .db-cb .shiki,
:root.dark .db-cb .shiki span{color:var(--shiki-dark)!important;font-style:var(--shiki-dark-font-style)!important;font-weight:var(--shiki-dark-font-weight)!important;text-decoration:var(--shiki-dark-text-decoration)!important}
.db-cb .cbln code{counter-reset:line;counter-increment:line 0}
.db-cb .cbln .line::before{content:counter(line);counter-increment:line;display:inline-block;min-width:1.5rem;padding-right:.75rem;margin-right:1rem;text-align:right;font-size:.75rem;line-height:1.7;user-select:none;color:color-mix(in srgb,var(--muted-foreground,#888) 55%,transparent)}
.db-cb .cbhl .line-highlighted{display:block;background-color:oklch(0.828 0.189 84.429/.12);border-left:2px solid oklch(0.769 0.188 70.08);margin:0 -1rem;padding:0 1rem}
`;

function injectStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('ss-code-block')) return;
  const el = document.createElement('style');
  el.id = 'ss-code-block';
  el.textContent = CB_STYLES;
  document.head.appendChild(el);
}

// -- Types --

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
  showLineNumbers?: boolean;
  scrollable?: boolean;
  maxHeight?: number;
  highlightLines?: number[];
  /** Tailwind class(es) applied to the code body — e.g. "bg-muted", "bg-slate-950" */
  bodyClassName?: string;
  className?: string;
}

export interface FileEntry {
  filename: string;
  code: string;
  language?: string;
}

export interface LanguageTab {
  label: string;
  filename: string;
  code: string;
  language?: string;
}

// -- Shiki renderer --

// Escape a string for safe injection into the plaintext fallback markup below.
function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Fallback for a language Shiki does not know (or any highlight failure): render
// the raw code as escaped plaintext, preserving the `.shiki`/`.line` hooks so the
// wrapper's line-number and highlight CSS still applies. Never throws — this
// replaces the uncaught client-side `ShikiError` that otherwise cascades into a
// PAGEERROR and breaks other page scripts.
function plaintextFallback(code: string): string {
  const lines = code
    .split('\n')
    .map((l) => `<span class="line">${escapeHtml(l)}</span>`)
    .join('\n');
  return `<pre class="shiki" tabindex="-1"><code>${lines}</code></pre>`;
}

async function renderCode(code: string, language: string, highlightLines?: number[]): Promise<string> {
  try {
    return await codeToHtml(code, {
      lang: language as BundledLanguage,
      themes: { light: 'github-light', dark: 'github-dark' },
      tabindex: false,
      transformers: [
        {
          pre(node) {
            // Strip shiki's inline background-color so the wrapper's bodyClassName shows through
            if (node.properties?.['style']) {
              node.properties['style'] = (node.properties['style'] as string)
                .replace(/background-color:\s*[^;]+;?\s*/gi, '')
                .replace(/--shiki-dark-bg:\s*[^;]+;?\s*/gi, '');
            }
          },
          line(node, line) {
            if (highlightLines?.includes(line)) {
              this.addClassToHast(node, 'line-highlighted');
            }
          },
        },
      ],
    });
  } catch {
    // Unknown language or any Shiki error → escaped-plaintext <pre>, never throw.
    return plaintextFallback(code);
  }
}

// -- Copy button --

function CopyBtn({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (typeof window === 'undefined' || !navigator?.clipboard) return;
    void navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={copy}>
      {copied ? <Check className="h-3.5 w-3.5 text-teal-400" /> : <Copy className="h-3.5 w-3.5" />}
    </Button>
  );
}

// -- Internal code renderer --

interface RendererProps {
  code: string;
  language: string;
  showLineNumbers: boolean;
  scrollable: boolean;
  maxHeight: number;
  highlightLines?: number[];
  bodyClassName?: string;
}

function CodeRenderer({
  code,
  language,
  showLineNumbers,
  scrollable,
  maxHeight,
  highlightLines,
  bodyClassName,
}: RendererProps) {
  const [html, setHtml] = useState<string | null>(null);

  // Depend on a stable key: an inline `highlightLines={[3]}` literal is a new
  // reference each render, which would otherwise re-run the full Shiki highlight
  // on every parent re-render.
  const highlightKey = highlightLines?.join(',');
  useEffect(() => {
    let cancelled = false;
    injectStyles();
    void renderCode(code, language, highlightLines).then((h) => {
      if (!cancelled) setHtml(h);
    });
    return () => {
      cancelled = true;
    };
  }, [code, language, highlightKey]);

  return (
    <div
      className={cn('db-cb overflow-x-auto', scrollable && 'overflow-y-auto', bodyClassName ?? 'bg-background')}
      style={scrollable ? { maxHeight: `${maxHeight}px` } : undefined}
    >
      {html ? (
        <div
          dangerouslySetInnerHTML={{ __html: html }}
          className={cn(
            'text-sm [&>pre]:p-4 [&_.line]:leading-[1.7]',
            showLineNumbers && 'cbln',
            highlightLines?.length && 'cbhl',
          )}
        />
      ) : (
        <div className="flex h-16 items-center justify-center">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
        </div>
      )}
    </div>
  );
}

// -- CodeBlock --

export function CodeBlock({
  code,
  language = 'tsx',
  filename,
  showLineNumbers = false,
  scrollable = false,
  maxHeight = 400,
  highlightLines,
  bodyClassName,
  className,
}: CodeBlockProps) {
  return (
    <div className={cn('rounded-lg border overflow-hidden', className)}>
      <div className="flex h-10 items-center justify-between gap-2 border-b bg-muted/50 px-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <FileCode2 className="h-4 w-4 shrink-0" />
          <span className="truncate font-mono text-xs">{filename ?? language}</span>
        </div>
        <CopyBtn code={code} />
      </div>
      <CodeRenderer
        code={code}
        language={language}
        showLineNumbers={showLineNumbers}
        scrollable={scrollable}
        maxHeight={maxHeight}
        highlightLines={highlightLines}
        bodyClassName={bodyClassName}
      />
    </div>
  );
}

// -- MultiFileCodeBlock --

interface MultiFileCodeBlockProps {
  files: FileEntry[];
  showLineNumbers?: boolean;
  scrollable?: boolean;
  maxHeight?: number;
  bodyClassName?: string;
  className?: string;
}

export function MultiFileCodeBlock({
  files,
  showLineNumbers = false,
  scrollable = false,
  maxHeight = 400,
  bodyClassName,
  className,
}: MultiFileCodeBlockProps) {
  const [active, setActive] = useState(files[0]?.filename ?? '');
  const file = files.find((f) => f.filename === active) ?? files[0];

  // Reset the selection if `files` changes and `active` no longer resolves.
  useEffect(() => {
    if (!files.some((f) => f.filename === active)) {
      setActive(files[0]?.filename ?? '');
    }
  }, [files, active]);

  return (
    <div className={cn('rounded-lg border overflow-hidden', className)}>
      <div className="flex items-center justify-between border-b bg-muted/50">
        <div className="flex overflow-x-auto no-scrollbar pl-1">
          {files.map((f) => (
            <button
              key={f.filename}
              onClick={() => setActive(f.filename)}
              className={cn(
                'h-10 px-3 font-mono text-xs shrink-0 border-b-2 transition-colors',
                active === f.filename
                  ? 'border-foreground text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {f.filename}
            </button>
          ))}
        </div>
        {file && (
          <div className="pr-3 shrink-0">
            <CopyBtn code={file.code} />
          </div>
        )}
      </div>
      {file && (
        <CodeRenderer
          code={file.code}
          language={file.language ?? 'tsx'}
          showLineNumbers={showLineNumbers}
          scrollable={scrollable}
          maxHeight={maxHeight}
          bodyClassName={bodyClassName}
        />
      )}
    </div>
  );
}

// -- LanguageTabsCodeBlock --

interface LanguageTabsCodeBlockProps {
  tabs: LanguageTab[];
  showLineNumbers?: boolean;
  scrollable?: boolean;
  maxHeight?: number;
  bodyClassName?: string;
  className?: string;
}

export function LanguageTabsCodeBlock({
  tabs,
  showLineNumbers = false,
  scrollable = false,
  maxHeight = 400,
  bodyClassName,
  className,
}: LanguageTabsCodeBlockProps) {
  const [active, setActive] = useState(tabs[0]?.label ?? '');
  const tab = tabs.find((t) => t.label === active) ?? tabs[0];

  // Reset the selection if `tabs` changes and `active` no longer resolves.
  useEffect(() => {
    if (!tabs.some((t) => t.label === active)) {
      setActive(tabs[0]?.label ?? '');
    }
  }, [tabs, active]);

  return (
    <div className={cn('rounded-lg border overflow-hidden', className)}>
      {/* Language selector */}
      <div className="flex items-center border-b bg-muted/50 px-2 overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <button
            key={t.label}
            onClick={() => setActive(t.label)}
            className={cn(
              'h-10 px-3 text-sm font-medium shrink-0 border-b-2 transition-colors',
              active === t.label
                ? 'border-foreground text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Filename + copy */}
      {tab && (
        <>
          <div className="flex h-10 items-center justify-between gap-2 border-b bg-muted/50 px-4">
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileCode2 className="h-4 w-4 shrink-0" />
              <span className="truncate font-mono text-xs">{tab.filename}</span>
            </div>
            <CopyBtn code={tab.code} />
          </div>
          <CodeRenderer
            code={tab.code}
            language={tab.language ?? 'tsx'}
            showLineNumbers={showLineNumbers}
            scrollable={scrollable}
            maxHeight={maxHeight}
            bodyClassName={bodyClassName}
          />
        </>
      )}
    </div>
  );
}
