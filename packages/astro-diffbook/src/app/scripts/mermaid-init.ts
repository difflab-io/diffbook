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

    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      securityLevel: 'loose',
      themeVariables: {
        primaryColor: hex('--primary'),
        primaryTextColor: hex('--foreground'),
        primaryBorderColor: hex('--border'),
        lineColor: hex('--muted'),
        secondaryColor: hex('--secondary'),
        tertiaryColor: hex('--accent'),
        background: hex('--background'),
      },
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
  const io = new IntersectionObserver(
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
  );

  for (const el of elements) {
    io.observe(el);
  }

  // MutationObserver: re-render all diagrams when theme/dark class changes.
  const mo = new MutationObserver(() => {
    for (const el of elements) {
      if (el.getAttribute('data-mermaid-rendered') === 'true') {
        const code = el.getAttribute('data-mermaid-code');
        if (code) debouncedRender(el, code);
      }
    }
  });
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
