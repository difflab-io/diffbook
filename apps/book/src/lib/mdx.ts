import { compile, run } from '@mdx-js/mdx';
import rehypeShiki from '@shikijs/rehype';
import { rehypeCollectToc, rehypeMarkMermaid, rehypeSlug, type TocItem } from 'diffbook-core';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { mdxComponents } from './mdx-components';
import * as jsxRuntime from './mdx-jsx-runtime';
import { extractBookmarkUrls, primeOgCards } from './og';
import { preprocessMath } from './preprocess-math';

export async function renderMdx(source: string): Promise<{ html: string; toc: TocItem[] }> {
  // BookDocument supplies the page title for both Markdown and MDX pages.
  const body = source.replace(/^\s*#\s+[^\n]+\n?/, '');
  const toc: TocItem[] = [];

  await primeOgCards(extractBookmarkUrls(source));
  const code = await compile(preprocessMath(body), {
    outputFormat: 'function-body',
    remarkPlugins: [remarkGfm, remarkMath],
    rehypePlugins: [
      rehypeMarkMermaid,
      [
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
  const { default: Content } = await run(code, {
    ...jsxRuntime,
    baseUrl: import.meta.url,
  } as Parameters<typeof run>[1]);
  const rendered = Content({ components: mdxComponents }) as unknown as jsxRuntime.RawHtml;
  return { html: rendered.html, toc };
}
