import { Button, Notice } from '@cloudvoyant/helical-react';
import type { BookConfig, BookTreeNode } from 'diffbook-core';
import type { ClientBookLinks } from '../lib/book-links';
import { BookNavbar } from './book-navbar';
import { SettingsDialog } from './settings-dialog';
import { useScrolled } from '../lib/use-scrolled';

interface BookHomeProps {
  config: BookConfig;
  tree: BookTreeNode[];
  links: ClientBookLinks;
  catalogHome?: string;
}

function Contents({
  nodes,
  links,
  depth = 0,
  parentNum = '',
}: {
  nodes: BookTreeNode[];
  links: ClientBookLinks;
  depth?: number;
  parentNum?: string;
}) {
  return (
    <ol className={depth === 0 ? 'space-y-2' : 'ml-9 mt-1.5 space-y-1.5'}>
      {nodes.map((node, index) => {
        const num = depth === 0 ? String(index + 1) : `${parentNum}.${index + 1}`;
        return (
          <li key={node.title + (node.slug ?? '')}>
            {node.slug ? (
              <a
                href={links.document(node.slug)}
                className={
                  depth === 0
                    ? 'flex items-baseline gap-3 font-medium transition-colors hover:text-primary'
                    : 'flex items-baseline gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground'
                }
              >
                <span
                  aria-hidden="true"
                  className={`shrink-0 font-mono text-sm text-muted-foreground${depth === 0 ? ' w-6 text-right' : ''}`}
                >
                  {num}
                </span>
                {node.title}
              </a>
            ) : (
              <span className={depth === 0 ? 'font-medium' : 'text-sm text-muted-foreground'}>{node.title}</span>
            )}
            {node.children && node.children.length > 0 && (
              <Contents nodes={node.children} links={links} depth={depth + 1} parentNum={num} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function BookHome({ config, tree, links, catalogHome }: BookHomeProps) {
  const home = config.home;
  const actions = (home?.actions ?? []).map((a) => ({ ...a, link: links.configured(a.link) }));
  const scrolled = useScrolled();

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className={`db-topnav sticky top-0 z-40 border-b bg-background transition-colors${scrolled ? '' : ' border-transparent'}`}
      >
        <BookNavbar
          title={config.title}
          nav={(config.nav ?? []).map((item) => ({ ...item, link: links.configured(item.link) }))}
          showMenu={false}
          homeLink={catalogHome ?? links.home}
          searchLink={links.search}
          github={config.repo}
          appearanceControl={<SettingsDialog />}
        />
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-16">
        {home?.notice && (
          <Notice variant={home.notice.variant ?? 'info'} title={home.notice.title}>
            {home.notice.body}
          </Notice>
        )}
        <div className="not-prose px-4 pt-10 pb-12 sm:pb-16 md:pt-10">
          <div className="mx-auto max-w-4xl md:flex md:items-start md:gap-12 md:text-left">
            {/* Cover — sticky on md+; top = navbar (57px) + section top padding (40px) */}
            <div className="mx-auto mb-8 flex shrink-0 justify-center self-start md:sticky md:top-[97px] md:mx-0 md:mb-0 md:block">
              {home?.cover ? (
                <img src={home.cover} alt="" className="aspect-[2/3] w-full max-w-[15rem] object-cover shadow-xl" />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex aspect-[2/3] w-60 flex-col items-center justify-center bg-gradient-to-b from-secondary to-accent p-6 text-center shadow-xl"
                >
                  <span className="text-xl font-bold leading-snug tracking-tight text-secondary-foreground">
                    {config.title}
                  </span>
                </div>
              )}
            </div>

            {/* Right column: title / tagline / actions / TOC */}
            <div className="flex min-w-0 flex-1 flex-col gap-10">
              <div className="flex flex-col items-start gap-4">
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">{config.title}</h1>
                {home?.tagline && (
                  <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">{home.tagline}</p>
                )}
                {actions.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {actions.map((action, i) => (
                      <Button
                        key={action.link}
                        asChild
                        variant={i === 0 ? 'solid' : 'outline'}
                        size="lg"
                        className="rounded-lg px-5 no-underline"
                      >
                        <a href={action.link}>{action.text}</a>
                      </Button>
                    ))}
                  </div>
                )}
              </div>
              <section aria-label="Table of contents">
                <h2 className="mb-4 border-b border-border pb-2 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                  Contents
                </h2>
                <Contents nodes={tree} links={links} />
              </section>
            </div>
          </div>
        </div>
      </main>
      {config.copyright?.text && (
        <footer className="mt-auto px-4 pb-6 pt-12 text-center text-xs text-muted-foreground">
          <p>
            {config.copyright.url ? (
              <a
                href={config.copyright.url}
                target="_blank"
                rel="noreferrer noopener"
                className="underline-offset-4 transition-colors hover:text-foreground hover:underline"
              >
                {config.copyright.text}
              </a>
            ) : (
              config.copyright.text
            )}
          </p>
        </footer>
      )}
    </div>
  );
}
