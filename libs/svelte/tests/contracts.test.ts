import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import type {
  SidebarProps,
  NavbarProps,
  HeroProps,
  CardProps,
  TableOfContentProps,
  CodeBlockProps,
} from 'diffbook-core/contracts';

import Sidebar from '../src/Sidebar.svelte';
import Navbar from '../src/Navbar.svelte';
import Hero from '../src/Hero.svelte';
import Card from '../src/Card.svelte';
import TableOfContent from '../src/TableOfContent.svelte';
import CodeBlock from '../src/CodeBlock.svelte';

afterEach(() => cleanup());

describe('component contract conformance', () => {
  it('Sidebar accepts SidebarProps and renders active link', () => {
    const props: SidebarProps = {
      nav: [
        { label: 'Guide', items: [{ label: 'Intro', link: '/intro' }] },
        { label: 'Config', link: '/config' },
      ],
      currentPath: '/config',
    };
    const { getByText } = render(Sidebar, { props });
    expect(getByText('Intro')).toBeTruthy();
    const active = getByText('Config');
    expect(active.getAttribute('aria-current')).toBe('page');
  });

  it('Navbar accepts NavbarProps and renders title + nav', () => {
    const props: NavbarProps = {
      title: 'diffbook',
      nav: [{ text: 'GitHub', link: 'https://example.com' }],
      showSearch: false,
    };
    const { getByText } = render(Navbar, { props });
    expect(getByText('diffbook')).toBeTruthy();
    expect(getByText('GitHub')).toBeTruthy();
  });

  it('Navbar renders the logo image (alt=title) when logo is set', () => {
    const props: NavbarProps = {
      title: 'diffbook',
      logo: '/logo.svg',
      nav: [],
      showSearch: false,
    };
    const { getByAltText } = render(Navbar, { props });
    const img = getByAltText('diffbook') as HTMLImageElement;
    expect(img.tagName).toBe('IMG');
    expect(img.getAttribute('src')).toBe('/logo.svg');
  });

  it('Hero accepts HeroProps and renders title + primary action', () => {
    const props: HeroProps = {
      title: 'Docs that diff',
      tagline: 'A tiny SSG',
      actions: [{ text: 'Get started', link: '/getting-started' }],
    };
    const { getByText } = render(Hero, { props });
    expect(getByText('Docs that diff')).toBeTruthy();
    expect(getByText('Get started')).toBeTruthy();
  });

  it('Card accepts CardProps and renders an anchor when href present', () => {
    const props: CardProps = {
      title: 'Theming',
      href: '/theming',
      description: 'Swap themes',
      icon: '🎨',
    };
    const { getByText } = render(Card, { props });
    const title = getByText('Theming');
    expect(title.closest('a')?.getAttribute('href')).toBe('/theming');
    expect(getByText('Swap themes')).toBeTruthy();
  });

  it('TableOfContent accepts TableOfContentProps and lists depth 2-3 headings', () => {
    const props: TableOfContentProps = {
      headings: [
        { depth: 1, slug: 'title', text: 'Title' },
        { depth: 2, slug: 'install', text: 'Install' },
        { depth: 3, slug: 'npm', text: 'npm' },
        { depth: 4, slug: 'deep', text: 'Deep' },
      ],
      activeSlug: 'install',
    };
    const { getByText, queryByText } = render(TableOfContent, { props });
    expect(getByText('Install')).toBeTruthy();
    expect(getByText('npm')).toBeTruthy();
    expect(queryByText('Deep')).toBeNull();
  });

  it('CodeBlock accepts CodeBlockProps and renders code + filename', () => {
    const props: CodeBlockProps = {
      code: 'const x = 1;',
      lang: 'ts',
      filename: 'demo.ts',
    };
    const { getByText } = render(CodeBlock, { props });
    expect(getByText('demo.ts')).toBeTruthy();
    expect(getByText('const x = 1;')).toBeTruthy();
  });
});
