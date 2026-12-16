import { createElement, useEffect, useRef } from 'react';
import type { Root } from 'react-dom/client';
import { useRouter } from '@tanstack/react-router';

/**
 * Renders an article whose body was turned into Shiki-highlighted HTML on the
 * server (Diffbook's `renderArticle` or MDX bridge). The HTML is mounted directly — no
 * `run()`/`eval`, so it works under a strict CSP. A client effect progressively
 * enhances it: a copy button per code block, and mermaid rendering for
 * `pre.mermaid` blocks (mermaid itself still uses eval, so diagrams are the one
 * piece that a strict CSP can block — code and prose are unaffected).
 *
 * Outside the static export it also intercepts internal in-content links and routes
 * them through the router for client-side, basepath-aware navigation; same-page
 * `#fragment` links scroll in place. On the static export there is no server for
 * loaders, so links hard-navigate to the prerendered page instead (no interceptor).
 */
const STATIC_EXPORT = import.meta.env.VITE_DIFFBOOK_STATIC === '1';

export function ArticleBody({ html }: { html: string }) {
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    let cancelled = false;
    const isCancelled = () => cancelled;
    const codeRoots: Root[] = [];
    void hydrateCodeBlocks(root, isCancelled, codeRoots);

    const onClick = STATIC_EXPORT ? null : (event: MouseEvent) => handleArticleLinkClick(event, router);
    if (onClick) root.addEventListener('click', onClick, true);

    const paint = () => {
      if (!cancelled) void renderMermaid(root, document.documentElement.classList.contains('dark'), isCancelled);
    };
    paint();

    // Re-render mermaid when the .dark class toggles on <html>.
    const observer = new MutationObserver(() => paint());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      cancelled = true;
      if (onClick) root.removeEventListener('click', onClick, true);
      observer.disconnect();
      queueMicrotask(() => {
        for (const r of codeRoots) r.unmount();
      });
    };
  }, [html, router]);

  return (
    <article ref={ref} className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

function extractInternalHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as HTMLElement | null)?.closest('a');
  if (!anchor || anchor.target || anchor.hasAttribute('download') || anchor.getAttribute('rel') === 'external') {
    return null;
  }
  const href = anchor.getAttribute('href');
  if (!href || !href.startsWith('/') || href.startsWith('//')) return null;
  return href;
}

function stripBasePath(pathname: string, base: string, requireBoundary: boolean): string {
  if (!base) return pathname;
  const matches = requireBoundary ? pathname === base || pathname.startsWith(`${base}/`) : pathname.startsWith(base);
  return matches ? pathname.slice(base.length) || '/' : pathname;
}

function handleArticleLinkClick(event: MouseEvent, router: ReturnType<typeof useRouter>): void {
  const href = extractInternalHref(event);
  if (!href) return;
  const [linkPath, linkHash] = href.split('#');
  // Strip the basepath to compare against base-agnostic hrefs. From BASE_URL, not
  // router.basepath (unset during SSR/hydration).
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const currentPath = stripBasePath(window.location.pathname, base, false);
  event.preventDefault();
  if (linkHash !== undefined && linkPath.split('?')[0] === currentPath) {
    // Same-page #fragment: scroll in place, keeping the basepath in the URL bar.
    const el = linkHash ? document.getElementById(decodeURIComponent(linkHash)) : null;
    if (el) el.scrollIntoView();
    else window.scrollTo({ top: 0 });
    history.replaceState(null, '', `${base}${href}`);
    return;
  }
  // navigate() re-adds the basepath; strip it so a base-ful href doesn't double.
  void router.navigate({ to: stripBasePath(href, base, true) });
}

/** Hydrate each server-highlighted `pre.shiki` block into a Helical `<CodeBlock>`. */
async function hydrateCodeBlocks(root: HTMLElement, isCancelled: () => boolean, roots: Root[]): Promise<void> {
  const blocks = [...root.querySelectorAll<HTMLPreElement>('pre.shiki')].filter(
    (pre) => !pre.closest('[data-code-block]'),
  );
  if (blocks.length === 0) return;

  const [{ createRoot }, { CodeBlock }] = await Promise.all([
    import('react-dom/client'),
    import('@cloudvoyant/helical-react/code-block'),
  ]);
  if (isCancelled()) return;

  for (const pre of blocks) {
    if (!pre.isConnected || pre.closest('[data-code-block]')) continue;
    const codeEl = pre.querySelector('code');
    const langMatch = codeEl?.className.match(/language-(\S+)/);
    const rawLang = langMatch?.[1] ?? 'text';
    const language = rawLang === 'plaintext' ? 'text' : rawLang;
    const code = pre.textContent ?? '';
    const html = pre.outerHTML;

    const host = document.createElement('div');
    host.className = 'not-prose my-4';
    pre.replaceWith(host);

    const reactRoot = createRoot(host);
    reactRoot.render(createElement(CodeBlock, { code, language, html }));
    roots.push(reactRoot);
  }
}

const MERMAID_FALLBACK_DARK = {
  primaryColor: '#1e2438',
  primaryTextColor: '#f5f5f5',
  primaryBorderColor: '#6366f1',
  lineColor: '#94a3b8',
  secondaryColor: '#161b2e',
  tertiaryColor: '#252c44',
  background: '#0f1322',
  mainBkg: '#1e2438',
  nodeBorder: '#6366f1',
  clusterBkg: '#161b2e',
  clusterBorder: '#334155',
  edgeLabelBackground: '#0f1322',
  textColor: '#f5f5f5',
};
const MERMAID_FALLBACK_LIGHT = {
  primaryColor: '#f4f5f9',
  primaryTextColor: '#111827',
  primaryBorderColor: '#4f46e5',
  lineColor: '#64748b',
  secondaryColor: '#eef0f6',
  tertiaryColor: '#ffffff',
  background: '#ffffff',
  mainBkg: '#f4f5f9',
  nodeBorder: '#4f46e5',
  clusterBkg: '#f8fafc',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  textColor: '#111827',
};

/** Resolve an active CSS color token (including oklch) into a #rrggbb hex string
 *  that Mermaid's theme engine can parse and shade without falling back to brown/gray. */
function resolveCssTokenHex(varName: string, fallback: string): string {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    if (!raw) return fallback;
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a === 0) return fallback;
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
  } catch {
    return fallback;
  }
}

function resolveMermaidThemeVariables(dark: boolean): Record<string, string> {
  const fb = dark ? MERMAID_FALLBACK_DARK : MERMAID_FALLBACK_LIGHT;
  const background = resolveCssTokenHex('--background', fb.background);
  const card = resolveCssTokenHex('--card', fb.mainBkg);
  const secondary = resolveCssTokenHex('--secondary', fb.secondaryColor);
  const muted = resolveCssTokenHex('--muted', fb.clusterBkg);
  const foreground = resolveCssTokenHex('--foreground', fb.primaryTextColor);
  const mutedForeground = resolveCssTokenHex('--muted-foreground', fb.lineColor);
  const primary = resolveCssTokenHex('--primary', fb.primaryBorderColor);
  const border = resolveCssTokenHex('--border', fb.clusterBorder);

  return {
    darkMode: String(dark),
    background,
    mainBkg: card,
    primaryColor: card,
    primaryTextColor: foreground,
    primaryBorderColor: primary,
    nodeBorder: primary,
    lineColor: mutedForeground,
    secondaryColor: secondary,
    secondaryTextColor: foreground,
    secondaryBorderColor: border,
    tertiaryColor: muted,
    tertiaryTextColor: foreground,
    tertiaryBorderColor: border,
    clusterBkg: muted,
    clusterBorder: border,
    edgeLabelBackground: background,
    textColor: foreground,
    titleColor: foreground,
    actorBkg: card,
    actorBorder: primary,
    actorTextColor: foreground,
    actorLineColor: border,
    signalColor: mutedForeground,
    signalTextColor: foreground,
    labelBoxBkgColor: card,
    labelBoxBorderColor: border,
    labelTextColor: foreground,
    noteBkgColor: secondary,
    noteBorderColor: border,
    noteTextColor: foreground,
  };
}

let mermaidSeq = 0;

function componentMermaidSource(el: HTMLElement): string {
  const source = el.getAttribute('data-mermaid-code') ?? '';
  try {
    const parsed: unknown = JSON.parse(source);
    if (typeof parsed === 'string') return parsed;
  } catch {
    // Support pages rendered by the previous raw-attribute component.
  }
  return source.replace(/\\n/g, '\n');
}

/** Render (and re-render on theme toggle) mermaid blocks. mermaid is dynamically
 *  imported so it never touches the SSR/initial bundle. `isCancelled` lets an
 *  unmount/navigation abort mid-flight so we don't mutate a detached tree. */
async function renderMermaid(root: HTMLElement, dark: boolean, isCancelled: () => boolean): Promise<void> {
  // Fenced Markdown/MDX diagrams use `pre.mermaid`; the explicit MDX component
  // renders a `data-mermaid-code` placeholder. Existing diagrams retain their
  // source for re-rendering when the color mode changes.
  const fresh = [...root.querySelectorAll<HTMLElement>('pre.mermaid')].map((el) => ({
    el,
    src: el.textContent ?? '',
    rendered: false,
  }));
  const components = [...root.querySelectorAll<HTMLElement>('[data-mermaid-code]')].map((el) => ({
    el,
    src: componentMermaidSource(el),
    rendered: false,
  }));
  const existing = [...root.querySelectorAll<HTMLElement>('[data-mermaid-src]')].map((el) => ({
    el,
    src: el.getAttribute('data-mermaid-src') ?? '',
    rendered: true,
  }));
  const targets = [...fresh, ...components, ...existing];
  if (targets.length === 0) return;

  const mermaid = (await import('mermaid')).default;
  if (isCancelled()) return;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'base',
    themeVariables: resolveMermaidThemeVariables(dark),
  });

  for (const t of targets) {
    try {
      const { svg } = await mermaid.render(`wiki-mmd-${Date.now()}-${mermaidSeq++}`, t.src);
      if (isCancelled()) return;
      if (t.rendered) {
        t.el.innerHTML = svg;
      } else {
        const div = document.createElement('div');
        div.className = 'not-prose my-4 flex justify-center overflow-x-auto [&>svg]:max-w-full';
        div.setAttribute('data-mermaid-src', t.src);
        div.innerHTML = svg;
        t.el.replaceWith(div);
      }
    } catch {
      /* invalid diagram — leave the source block as-is */
    }
  }
}
