import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import type { SidebarProps, NavbarProps, HeroProps, CardProps } from 'diffbook-core/contracts';

import Sidebar from '../src/Sidebar.svelte';
import Navbar from '../src/Navbar.svelte';
import Hero from '../src/Hero.svelte';
import Card from '../src/Card.svelte';

const MOBILE_WIDTH = 360;

beforeEach(() => {
  // Simulate a 360px mobile viewport (jsdom defaults to 1024).
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    value: MOBILE_WIDTH,
  });
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    value: MOBILE_WIDTH,
  });
});

afterEach(() => cleanup());

/**
 * jsdom does not do layout, so `scrollWidth`/`clientWidth` are 0 by default and
 * cannot measure real overflow. This suite asserts the structural invariants that
 * PREVENT overflow at 360px (per _shared-contract.md Responsiveness): mobile-only
 * affordances are present and wide/desktop-only regions are gated behind
 * responsive-hide classes. A true pixel overflow check belongs in an e2e/visual
 * pass; these assertions lock the mobile-first class contract.
 */
describe('responsive: no-overflow structural invariants at 360px', () => {
  it('Navbar exposes a sidebar toggle and collapses the top nav (< md)', () => {
    const props: NavbarProps = {
      title: 'diffbook',
      nav: [{ text: 'Guide', link: '/guide' }],
      showSearch: true,
      showMenu: true,
    };
    const { getByLabelText, container } = render(Navbar, { props });
    // Sidebar trigger present (all widths on docs pages: mobile drawer / desktop collapse).
    const toggle = getByLabelText('Toggle sidebar');
    // Adequate tap target.
    expect(toggle.className).toContain('h-9');
    expect(toggle.className).toContain('w-9');
    // Desktop top-nav is hidden until md.
    const topNav = container.querySelector('nav');
    expect(topNav?.className).toContain('hidden');
    expect(topNav?.className).toContain('md:flex');
  });

  it('Sidebar renders a mobile drawer arm hidden on lg (persistent panel hidden < lg)', () => {
    const props: SidebarProps = {
      nav: [{ label: 'Intro', link: '/intro' }],
      currentPath: '/intro',
    };
    const { container } = render(Sidebar, { props });
    // Persistent panel is hidden below lg.
    const persistent = container.querySelector('.hidden.lg\\:block');
    expect(persistent).not.toBeNull();
    // Mobile drawer arm is hidden at lg+.
    const drawer = container.querySelector('.lg\\:hidden');
    expect(drawer).not.toBeNull();
  });

  it('Hero stacks (flex-col) and scales type down on mobile', () => {
    const props: HeroProps = { title: 'Docs that diff', tagline: 'Tiny SSG' };
    const { container } = render(Hero, { props });
    const section = container.querySelector('section');
    expect(section?.className).toContain('flex-col');
    const h1 = container.querySelector('h1');
    // Mobile base size, scales up at sm/md.
    expect(h1?.className).toContain('text-3xl');
    expect(h1?.className).toContain('sm:text-4xl');
  });

  it('Card fills its grid cell and truncates a long title (no overflow)', () => {
    const props: CardProps = {
      title: 'A very very very long card title that could overflow a 360px cell',
      href: '/x',
      description: 'desc',
    };
    const { container } = render(Card, { props });
    const root = container.querySelector('a');
    expect(root?.className).toContain('h-full');
    const title = container.querySelector('h3');
    expect(title?.className).toContain('truncate');
    expect(title?.className).toContain('min-w-0');
  });
});
