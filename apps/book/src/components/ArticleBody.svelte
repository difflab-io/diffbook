<script lang="ts">
  import { goto } from '$app/navigation';
  import { base } from '$app/paths';
  import { mount, unmount } from 'svelte';
  import { isStaticExport } from '../lib/search-static';

  interface Props {
    html: string;
  }

  let { html }: Props = $props();
  let root: HTMLElement | undefined = $state();
  let mermaidSeq = 0;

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

  function componentMermaidSource(el: HTMLElement): string {
    const source = el.getAttribute('data-mermaid-code') ?? '';
    try {
      const parsed: unknown = JSON.parse(source);
      if (typeof parsed === 'string') return parsed;
    } catch {
      /* raw attribute fallback */
    }
    return source.replace(/\\n/g, '\n');
  }

  async function hydrateCodeBlocks(
    container: HTMLElement,
    isCancelled: () => boolean,
    instances: Record<string, unknown>[],
  ): Promise<void> {
    const blocks = [...container.querySelectorAll<HTMLPreElement>('pre.shiki')].filter(
      (pre) => !pre.closest('[data-code-block]'),
    );
    if (blocks.length === 0) return;

    const { CodeBlock } = await import('@cloudvoyant/helical-svelte/code-block');
    if (isCancelled()) return;

    for (const pre of blocks) {
      if (!pre.isConnected || pre.closest('[data-code-block]')) continue;
      const codeEl = pre.querySelector('code');
      const langMatch = codeEl?.className.match(/language-(\S+)/);
      const rawLang = langMatch?.[1] ?? 'text';
      const language = rawLang === 'plaintext' ? 'text' : rawLang;
      const code = pre.textContent ?? '';
      const preHtml = pre.outerHTML;

      const host = document.createElement('div');
      host.className = 'not-prose my-4';
      pre.replaceWith(host);

      const instance = mount(CodeBlock, { target: host, props: { code, language, html: preHtml } });
      instances.push(instance);
    }
  }

  async function renderMermaid(container: HTMLElement, dark: boolean, isCancelled: () => boolean): Promise<void> {
    const fresh = [...container.querySelectorAll<HTMLElement>('pre.mermaid')].map((el) => ({
      el,
      src: el.textContent ?? '',
      rendered: false,
    }));
    const components = [...container.querySelectorAll<HTMLElement>('[data-mermaid-code]')].map((el) => ({
      el,
      src: componentMermaidSource(el),
      rendered: false,
    }));
    const existing = [...container.querySelectorAll<HTMLElement>('[data-mermaid-src]')].map((el) => ({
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
        /* invalid diagram — leave source block as-is */
      }
    }
  }

  function isModifiedClick(event: MouseEvent): boolean {
    return (
      event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    );
  }

  function findInternalHref(target: EventTarget | null): string | null {
    const anchor = (target as HTMLElement | null)?.closest('a');
    if (!anchor || anchor.target || anchor.hasAttribute('download') || anchor.getAttribute('rel') === 'external') {
      return null;
    }
    const href = anchor.getAttribute('href');
    return href && href.startsWith('/') && !href.startsWith('//') ? href : null;
  }

  function stripBasePath(pathname: string, normalizedBase: string): string {
    if (!normalizedBase) return pathname;
    if (pathname === normalizedBase || pathname.startsWith(`${normalizedBase}/`)) {
      return pathname.slice(normalizedBase.length) || '/';
    }
    return pathname;
  }

  function handleInternalLinkClick(event: MouseEvent, normalizedBase: string): void {
    if (isModifiedClick(event)) return;
    const href = findInternalHref(event.target);
    if (!href) return;

    const [linkPath, linkHash] = href.split('#');
    const currentPath = stripBasePath(window.location.pathname, normalizedBase);
    const normalizedLinkPath = stripBasePath(linkPath, normalizedBase);

    event.preventDefault();
    if (linkHash !== undefined && normalizedLinkPath.split('?')[0] === currentPath) {
      const el = linkHash ? document.getElementById(decodeURIComponent(linkHash)) : null;
      if (el) el.scrollIntoView();
      else window.scrollTo({ top: 0 });
      history.replaceState(null, '', `${normalizedBase}${normalizedLinkPath}#${linkHash}`);
      return;
    }
    void goto(href);
  }

  $effect(() => {
    const container = root;
    const currentHtml = html;
    if (!container || currentHtml === undefined) return;

    let cancelled = false;
    let paintSeq = 0;
    const isCancelled = () => cancelled;
    const codeInstances: Record<string, unknown>[] = [];
    void hydrateCodeBlocks(container, isCancelled, codeInstances);

    const staticExport = isStaticExport();
    const normalizedBase = base.replace(/\/$/, '');
    const onClick = staticExport ? null : (event: MouseEvent) => handleInternalLinkClick(event, normalizedBase);
    if (onClick) container.addEventListener('click', onClick, true);

    const paint = () => {
      const seq = ++paintSeq;
      const isStale = () => cancelled || seq !== paintSeq;
      void renderMermaid(container, document.documentElement.classList.contains('dark'), isStale);
    };
    paint();

    const observer = new MutationObserver(() => paint());
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => {
      cancelled = true;
      if (onClick) container.removeEventListener('click', onClick, true);
      observer.disconnect();
      queueMicrotask(() => {
        for (const instance of codeInstances) {
          void unmount(instance);
        }
      });
    };
  });
</script>

<article bind:this={root} class="prose dark:prose-invert max-w-none">{@html html}</article>
