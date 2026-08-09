import type { BookConfig, BookPage, BookSource, BookTreeNode } from 'diffbook-core';
import type { BookLinks } from '../server/source-mode';

export interface BookView {
  config: BookConfig;
  tree: BookTreeNode[];
  pages: Pick<BookPage, 'slug' | 'title'>[];
  links: BookLinks;
}

export function pagesFromTree(nodes: BookTreeNode[]): Pick<BookPage, 'slug' | 'title'>[] {
  return nodes.flatMap((node) => [
    ...(node.slug ? [{ slug: node.slug, title: node.title }] : []),
    ...(node.children ? pagesFromTree(node.children) : []),
  ]);
}

export async function buildBookView(source: BookSource, links: BookLinks): Promise<BookView> {
  const [config, tree] = await Promise.all([source.config(), source.tree()]);
  return { config, tree, pages: pagesFromTree(tree), links };
}
