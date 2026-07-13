import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, waitFor } from '@testing-library/svelte';
import Search from '../src/Search.svelte';

interface FakeHit {
  data: () => Promise<{
    url: string;
    excerpt: string;
    meta: { title?: string };
  }>;
}

function stubPagefind(hits: FakeHit[]) {
  (window as unknown as { __pagefind?: unknown }).__pagefind = {
    search: vi.fn(async () => ({ results: hits })),
  };
}

afterEach(() => {
  cleanup();
  delete (window as unknown as { __pagefind?: unknown }).__pagefind;
  vi.restoreAllMocks();
});

describe('Search island', () => {
  it('renders ranked results from a Pagefind stub', async () => {
    stubPagefind([
      {
        data: async () => ({
          url: '/getting-started',
          excerpt: 'Install <mark>diffbook</mark>',
          meta: { title: 'Getting Started' },
        }),
      },
      {
        data: async () => ({
          url: '/config',
          excerpt: 'The <mark>diffbook</mark>.yaml schema',
          meta: { title: 'Configuration' },
        }),
      },
    ]);

    const { getByLabelText, getByText } = render(Search, {
      props: { placeholder: 'Search' },
    });

    // Open the dialog (trigger button).
    await fireEvent.click(getByLabelText('Open search'));

    const dialog = getByLabelText('Search') as HTMLElement;
    const field = dialog.querySelector('input') as HTMLInputElement;
    await fireEvent.input(field, { target: { value: 'diffbook' } });

    await waitFor(() => {
      expect(getByText('Getting Started')).toBeTruthy();
      expect(getByText('Configuration')).toBeTruthy();
    });

    const link = getByText('Getting Started').closest('a');
    expect(link?.getAttribute('href')).toBe('/getting-started');
  });

  it('falls back to client-side search when Pagefind is absent (dev)', async () => {
    // No window.__pagefind, and the dynamic import of /pagefind/pagefind.js will throw,
    // so runSearch falls back to the client index. The test stub of virtual:diffbook/content
    // has no routes, so a query yields "No results" (rather than crashing / a dead-end).
    const { getByLabelText, getByText } = render(Search, { props: {} });
    await fireEvent.click(getByLabelText('Open search'));

    const field = document.querySelector('div[role="dialog"] input') as HTMLInputElement;
    await fireEvent.input(field, { target: { value: 'anything' } });

    await waitFor(() => {
      expect(getByText(/No results/)).toBeTruthy();
    });
  });
});
