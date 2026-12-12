import type { Component } from 'svelte';
import { hydrateIslands, type IslandRegistry } from './island';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ISLAND_LOADERS: Record<string, () => Promise<{ default: Component<any> }>> = {
  Chart: async () => {
    const { Chart } = await import('@cloudvoyant/helical-svelte/chart');
    return { default: Chart };
  },
  Quiz: async () => {
    const { Quiz } = await import('@cloudvoyant/helical-svelte');
    return { default: Quiz };
  },
  SingleChoiceQuestion: async () => {
    const { SingleChoiceQuestion } = await import('@cloudvoyant/helical-svelte');
    return { default: SingleChoiceQuestion };
  },
  MultipleChoiceQuestion: async () => {
    const { MultipleChoiceQuestion } = await import('@cloudvoyant/helical-svelte');
    return { default: MultipleChoiceQuestion };
  },
  NumericQuestion: async () => {
    const { NumericQuestion } = await import('@cloudvoyant/helical-svelte');
    return { default: NumericQuestion };
  },
  YoutubeVideo: () => import('../components/islands/DiffbookYouTube.svelte'),
  YouTube: () => import('../components/islands/DiffbookYouTube.svelte'),
  CodeBlockCopy: () => import('../components/islands/DiffbookCodeBlockCopy.svelte'),
  MultiFileCodeBlock: async () => {
    const { MultiFileCodeBlock } = await import('@cloudvoyant/helical-svelte/code-block');
    return { default: MultiFileCodeBlock };
  },
  LanguageTabsCodeBlock: async () => {
    const { LanguageTabsCodeBlock } = await import('@cloudvoyant/helical-svelte/code-block');
    return { default: LanguageTabsCodeBlock };
  },
};

const loaded: IslandRegistry = {};
let pending: Promise<void> | null = null;

async function hydratePresent(): Promise<void> {
  const names = new Set<string>();
  document.querySelectorAll<HTMLElement>('[data-diffbook-island]').forEach((el) => {
    const name = el.getAttribute('data-diffbook-island');
    if (name && name in ISLAND_LOADERS && !(name in loaded)) {
      names.add(name);
    }
  });

  if (names.size > 0) {
    await Promise.all(
      [...names].map(async (name) => {
        try {
          const mod = await ISLAND_LOADERS[name]!();
          loaded[name] = mod.default;
        } catch (err) {
          console.error(`[diffbook] failed to load island "${name}":`, err);
        }
      }),
    );
  }

  hydrateIslands(loaded);
}

function schedule(): void {
  pending = (pending ?? Promise.resolve()).then(hydratePresent);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule, { once: true });
  } else {
    schedule();
  }
  document.addEventListener('diffbook:page-load', schedule);
}
