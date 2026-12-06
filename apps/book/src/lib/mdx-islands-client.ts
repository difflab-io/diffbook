import { createElement, type ComponentType } from 'react';
import { hydrateIslands, type IslandRegistry } from './island';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ISLAND_LOADERS: Record<string, () => Promise<{ default: ComponentType<any> }>> = {
  Chart: async () => {
    const { Chart } = await import('@cloudvoyant/helical-react/chart');
    return { default: Chart };
  },
  Quiz: async () => {
    const { Quiz } = await import('@cloudvoyant/helical-react');
    return { default: Quiz };
  },
  SingleChoiceQuestion: async () => {
    const { SingleChoiceQuestion } = await import('@cloudvoyant/helical-react');
    return { default: SingleChoiceQuestion };
  },
  MultipleChoiceQuestion: async () => {
    const { MultipleChoiceQuestion } = await import('@cloudvoyant/helical-react');
    return { default: MultipleChoiceQuestion };
  },
  NumericQuestion: async () => {
    const { NumericQuestion } = await import('@cloudvoyant/helical-react');
    return { default: NumericQuestion };
  },
  YoutubeVideo: async () => {
    const { YouTube, YoutubeTimestamps } = await import('@cloudvoyant/helical-react');
    function DiffbookYouTube(props: {
      id?: string;
      url?: string;
      title?: string;
      description?: string;
      chapters?: { t: number; label: string }[];
      poster?: string;
    }) {
      const rawUrl = props.url ?? props.id ?? '';
      const url = rawUrl.startsWith('http') ? rawUrl : `https://www.youtube.com/watch?v=${rawUrl}`;
      const timestamps =
        props.chapters && props.chapters.length > 0
          ? createElement(YoutubeTimestamps, { chapters: props.chapters })
          : null;
      return createElement(
        YouTube,
        { url, title: props.title, description: props.description, poster: props.poster },
        timestamps,
      );
    }
    return { default: DiffbookYouTube };
  },
  YouTube: async () => ISLAND_LOADERS.YoutubeVideo(),
  CodeBlockCopy: async () => {
    const { CodeBlock } = await import('@cloudvoyant/helical-react/code-block');
    function DiffbookCodeBlockCopy(props: { code: string; language?: string; filename?: string; title?: string }) {
      return createElement(CodeBlock, {
        code: props.code,
        language: props.language,
        filename: props.filename ?? props.title,
      });
    }
    return { default: DiffbookCodeBlockCopy };
  },
  MultiFileCodeBlock: async () => {
    const { MultiFileCodeBlock } = await import('@cloudvoyant/helical-react/code-block');
    return { default: MultiFileCodeBlock };
  },
  LanguageTabsCodeBlock: async () => {
    const { LanguageTabsCodeBlock } = await import('@cloudvoyant/helical-react/code-block');
    return { default: LanguageTabsCodeBlock };
  },
};

async function boot(): Promise<void> {
  const els = document.querySelectorAll<HTMLElement>('[data-diffbook-island]');
  if (els.length === 0) return;

  const needed = new Set<string>();
  for (const el of els) {
    const name = el.getAttribute('data-diffbook-island');
    if (name) needed.add(name);
  }

  const registry: IslandRegistry = {};
  const promises: Promise<void>[] = [];

  for (const name of needed) {
    const loader = ISLAND_LOADERS[name];
    if (!loader) continue;
    promises.push(
      loader().then((mod) => {
        registry[name] = mod.default;
      }),
    );
  }

  await Promise.all(promises);
  hydrateIslands(registry);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void boot());
  } else {
    void boot();
  }
  document.addEventListener('diffbook:page-load', () => void boot());
}
