// Stable public runtime surface for the shipped app (routes + DocsLayout).
//
// The packaged `.astro` files import EVERYTHING they need from THIS bare specifier
// (`astro-diffbook/runtime`) rather than deep-relative `../../*.js` paths OR a bare
// `diffbook-ui` import. Two reasons, both about `diffbook export app`, which copies
// only `src/app` → the user's `.diffbook/app/`:
//   1. A deep-relative `../../assets.js` would resolve to a nonexistent
//      `.diffbook/assets.js` once the file lives under `.diffbook/app/`.
//   2. `diffbook-ui` is a (nested) dependency of astro-diffbook, NOT a peer — users
//      install only `astro-diffbook`, so a bare `diffbook-ui` import does not resolve
//      from the user's project root where the exported file now lives.
// Both are avoided by re-exporting through this module, which physically lives inside
// the package: the `diffbook-ui` import then always originates from within
// astro-diffbook (where it resolves), and the exported app depends only on
// `astro-diffbook/runtime`. Keep the shipped `.astro` files importing from here only.
export { resolveAsset } from './assets.js';
export { headingsToToc } from './content.js';
export { buildReadingOrder } from './reading-order.js';
export type { Heading } from './types/index.js';

// UI pieces the shipped routes/layout consume, re-exported so the exported app needs
// no direct `diffbook-ui` dependency (see note above).
export { Notice, PrevNext, bootScript } from 'diffbook-ui';
