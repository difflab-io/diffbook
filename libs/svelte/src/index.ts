import type { Component } from 'svelte';
import type { SlotName } from 'diffbook-core/contracts';

import Sidebar from './Sidebar.svelte';
import Navbar from './Navbar.svelte';
import Hero from './Hero.svelte';
import Card from './Card.svelte';
import TableOfContent from './TableOfContent.svelte';
import CodeBlock from './CodeBlock.svelte';
import Search from './Search.svelte';

export { Sidebar, Navbar, Hero, Card, TableOfContent, CodeBlock, Search };

export { activeHeading, mobileMenuOpen, searchOpen } from './stores.js';
export { ThemeManager, themeManager } from './lib/theme-manager.js';
export type { DiffbookSettings, ColorMode } from './lib/theme-manager.js';

/**
 * The default component provider: a registry mapping every core `SlotName`
 * to its Svelte implementation. The core layout resolves
 * `virtual:diffbook/components/<Name>` to these entries.
 */
export const components: Record<SlotName, Component> = {
  Sidebar: Sidebar as Component,
  Navbar: Navbar as Component,
  Hero: Hero as Component,
  Card: Card as Component,
  TableOfContent: TableOfContent as Component,
  CodeBlock: CodeBlock as Component,
  Search: Search as Component,
};
