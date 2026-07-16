/**
 * Client-side mermaid initialization script. Injected by the astro-diffbook
 * integration on every page. It finds all `[data-mermaid-code]` placeholder
 * elements (rendered by the Mermaid React component at SSR time) and replaces
 * their content with rendered SVG diagrams.
 *
 * Features:
 * - Lazy loading: mermaid library is dynamically imported only when a diagram
 *   element enters the viewport (IntersectionObserver with 200px margin).
 * - Theme-aware: reads diffbook's OKLCH CSS custom properties, converts to hex
 *   via culori, and passes them as mermaid themeVariables.
 * - Re-renders on theme/dark toggle: a MutationObserver on <html> class changes
 *   triggers a re-render so diagrams follow live theme switches.
 * - Graceful error handling: on render failure, shows the raw code in a <pre>.
 */

let idCounter = 0;

// Module-level observer references so we can disconnect stale instances on
// Astro view-transition re-init (prevents leaked observers accumulating).
let currentIO: IntersectionObserver | undefined;
let currentMO: MutationObserver | undefined;

function readVar(v: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(v).trim();
}

async function renderDiagram(el: HTMLElement, code: string): Promise<void> {
  try {
    const [mermaidMod, culoriMod] = await Promise.all([import('mermaid'), import('culori')]);
    const mermaid = mermaidMod.default;
    const toRgb = culoriMod.converter('rgb');
    const { formatHex } = culoriMod;

    function hex(v: string): string {
      const raw = readVar(v);
      if (!raw) return '#888888';
      try {
        const rgb = toRgb(raw);
        return (rgb ? formatHex(rgb) : null) ?? '#888888';
      } catch {
        return '#888888';
      }
    }

    // `--primary` is near-black on the default (light) theme, so it must NOT be
    // used as a node fill paired with `--foreground` text (black-on-black). Fill
    // nodes with subtle SURFACE tokens (`--secondary`/`--muted`/`--card`) and pair
    // each fill with its matching `*-foreground` contrast token. Edges/labels sit
    // on the page background, so they use `--muted-foreground`/`--foreground`.
    const isDark = document.documentElement.classList.contains('dark');
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      securityLevel: 'loose',
      themeVariables: {
        darkMode: isDark,
        background: hex('--background'),
        // Flowchart nodes. Fills are subtle surface tokens that sit close to the
        // page background, so nodes need a clearly visible OUTLINE — use
        // `--muted-foreground` (a mid-tone that stays visible on both light and
        // dark themes), not the near-invisible `--border`.
        primaryColor: hex('--secondary'),
        primaryTextColor: hex('--secondary-foreground'),
        primaryBorderColor: hex('--muted-foreground'),
        mainBkg: hex('--secondary'),
        nodeBorder: hex('--muted-foreground'),
        nodeTextColor: hex('--secondary-foreground'),
        secondaryColor: hex('--muted'),
        secondaryTextColor: hex('--foreground'),
        tertiaryColor: hex('--accent'),
        tertiaryTextColor: hex('--accent-foreground'),
        // Edges, titles, clusters.
        lineColor: hex('--muted-foreground'),
        textColor: hex('--foreground'),
        titleColor: hex('--foreground'),
        // Arrow/edge labels: give them a distinct chip surface (--muted) instead
        // of the page background so they don't disappear into the page, and force
        // dark-on-light text below via themeCSS.
        edgeLabelBackground: hex('--muted'),
        clusterBkg: hex('--muted'),
        clusterBorder: hex('--muted-foreground'),
        // Sequence diagrams (actors + notes).
        actorBkg: hex('--secondary'),
        actorTextColor: hex('--secondary-foreground'),
        actorBorder: hex('--muted-foreground'),
        labelBoxBkgColor: hex('--secondary'),
        labelTextColor: hex('--secondary-foreground'),
        noteBkgColor: hex('--accent'),
        noteTextColor: hex('--accent-foreground'),
        noteBorderColor: hex('--muted-foreground'),
      },
      // themeVariables alone don't reliably color edge-label TEXT (mermaid often
      // leaves it light), and the label background rect can still inherit the page
      // color. Force both here: a --muted chip with padding + --foreground text.
      themeCSS:
        `.edgeLabel, .edgeLabel p, .edgeLabel span, .edgeLabel div { color: ${hex('--foreground')} !important; background-color: ${hex('--muted')} !important; }` +
        `.edgeLabel foreignObject > div { padding: 0 4px; border-radius: 4px; }` +
        `.edgeLabels .edgeLabel rect, .edgeLabel .labelBkg { fill: ${hex('--muted')} !important; opacity: 1 !important; }`,
    });

    const id = 'mmd-' + (idCounter++).toString(36);
    const { svg } = await mermaid.render(id, code);
    el.innerHTML = svg;
    el.setAttribute('data-mermaid-rendered', 'true');
  } catch {
    // Show raw code on error.
    const escaped = code.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    el.innerHTML =
      '<pre class="overflow-auto rounded-lg border bg-muted/50 p-4 text-sm text-foreground"><code>' +
      escaped +
      '</code></pre>';
  }
}

function initMermaidElements(): void {
  // Disconnect any observers from a previous call (view-transition navigation)
  // to prevent leaked observers accumulating on stale detached nodes.
  currentIO?.disconnect();
  currentMO?.disconnect();

  const elements = document.querySelectorAll<HTMLElement>('[data-mermaid-code]');
  if (elements.length === 0) return;

  // Track per-element state for debounced re-renders.
  const rafIds = new Map<HTMLElement, number>();

  function debouncedRender(el: HTMLElement, code: string): void {
    const existing = rafIds.get(el);
    if (existing != null) cancelAnimationFrame(existing);
    rafIds.set(
      el,
      requestAnimationFrame(() => {
        void renderDiagram(el, code);
      }),
    );
  }

  // IntersectionObserver: lazy-render diagrams when they scroll into view.
  const io = (currentIO = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const el = entry.target as HTMLElement;
          const code = el.getAttribute('data-mermaid-code');
          if (code) {
            io.unobserve(el);
            void renderDiagram(el, code);
          }
        }
      }
    },
    { rootMargin: '200px' },
  ));

  for (const el of elements) {
    io.observe(el);
  }

  // MutationObserver: re-render all diagrams when theme/dark class changes.
  const mo = (currentMO = new MutationObserver(() => {
    for (const el of elements) {
      if (el.getAttribute('data-mermaid-rendered') === 'true') {
        const code = el.getAttribute('data-mermaid-code');
        if (code) debouncedRender(el, code);
      }
    }
  }));
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
}

// Run on DOM ready.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initMermaidElements);
} else {
  initMermaidElements();
}

// Also handle Astro view transitions (re-init after page swap).
document.addEventListener('astro:page-load', initMermaidElements);
