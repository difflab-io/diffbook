import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { Bookmark, DiffbookMark, TableOfContents } from '../src';

describe('@diffbook/ui Svelte 5 components', () => {
  it('renders Bookmark fallback link when OgCardData has no title', () => {
    // Arrange
    const url = 'https://docs.example.test/guide';

    // Act
    const { body } = render(Bookmark, { props: { url } });

    // Assert
    expect(body).toContain(`href="${url}"`);
    expect(body).toContain('docs.example.test');
    expect(body).toContain('target="_blank"');
  });

  it('renders Bookmark rich card when OgCardData is provided', () => {
    // Arrange
    const url = 'https://docs.example.test/guide';
    const card = {
      url,
      title: 'Example Guide',
      description: 'Concise documentation summary',
      siteName: 'Example Docs',
      image: 'https://docs.example.test/og.png',
    };

    // Act
    const { body } = render(Bookmark, { props: { url, card } });

    // Assert
    expect(body).toContain('Example Guide');
    expect(body).toContain('Concise documentation summary');
    expect(body).toContain('Example Docs');
    expect(body).toContain('https://docs.example.test/og.png');
  });

  it('renders DiffbookMark with accessible SVG semantics', () => {
    // Arrange & Act
    const { body } = render(DiffbookMark, { props: { class: 'h-5 w-5 text-primary' } });

    // Assert
    expect(body).toContain('role="img"');
    expect(body).toContain('aria-label="diffbook"');
    expect(body).toContain('h-5 w-5 text-primary');
  });

  it('renders TableOfContents with only h2 and h3 headings inside the TOC landmark', () => {
    // Arrange
    const items = [
      { value: 'title', label: 'Page Title', depth: 1 },
      { value: 'overview', label: 'Overview', depth: 2 },
      { value: 'details', label: 'Details', depth: 3 },
      { value: 'deep', label: 'Too Deep', depth: 4 },
    ];

    // Act
    const { body } = render(TableOfContents, { props: { items } });

    // Assert
    expect(body).toContain('aria-label="Table of contents"');
    expect(body).toContain('On this page');
    expect(body).toContain('href="#overview"');
    expect(body).toContain('href="#details"');
    expect(body).toContain('aria-current="location"');
    expect(body).not.toContain('Page Title');
    expect(body).not.toContain('Too Deep');
  });
});
