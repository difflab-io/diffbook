import { compile, run } from '@mdx-js/mdx';
import { rehypeCollectToc, rehypeMarkMermaid, rehypeSlug, type TocItem } from 'diffbook-core';
import rehypeShiki from '@shikijs/rehype';
import { mdxComponents } from './mdx-components';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { renderToStaticMarkup } from 'react-dom/server';
import * as jsxRuntime from 'react/jsx-runtime';
import { preprocessMath } from './preprocess-math';
import { extractBookmarkUrls, primeOgCards } from './og';

export async function renderMdx(source: string): Promise<{ html: string; toc: TocItem[] }> {
  // BookDocument supplies the page title for both Markdown and MDX pages.
  const body = source.replace(/^\s*#\s+[^\n]+\n?/, '');
  const toc: TocItem[] = [];

  // Scrape Open Graph metadata for any <Bookmark> URLs and stash it in the
  // global map the SSR-only Bookmark reads, so rich cards are baked into the
  // rendered HTML instead of falling back to a bare link.
  await primeOgCards(extractBookmarkUrls(source));
  const code = await compile(preprocessMath(body), {
    outputFormat: 'function-body',
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [
      rehypeMarkMermaid,
      [
        // Shiki highlights every language in its bundled grammar set (@shikijs/rehype
        // loads the full bundle — the ~200 languages listed at https://shiki.style/languages).
        // `langAlias` maps our own fence tags onto those grammar ids; `mdx` isn't a
        // distinct grammar, so it borrows `jsx`. Unknown/empty fences fall back to plaintext.
        rehypeShiki,
        {
          themes: { light: 'github-light', dark: 'github-dark' },
          defaultColor: false,
          addLanguageClass: true,
          langAlias: { mdx: 'jsx' },
          defaultLanguage: 'plaintext',
          fallbackLanguage: 'plaintext',
        },
      ],
      rehypeKatex,
      rehypeSlug,
      [rehypeCollectToc, toc],
    ],
  });
  const { default: Content } = await run(code, { ...jsxRuntime, baseUrl: import.meta.url });
  return { html: renderToStaticMarkup(<Content components={mdxComponents} />), toc };
}
