/**
 * Resolve a favicon/logo/cover reference to a served URL.
 * - A URL (http/https, protocol-relative //, or absolute /) is used verbatim.
 * - Otherwise it's a path to a committed asset under `.diffbook/public/`, which is
 *   configured as Vite's `publicDir` and served at `<base>/<name>`. A leading
 *   `public/` segment (how it's written on disk / in config) is therefore stripped
 *   so `public/logo.svg` maps to the served URL `<base>/logo.svg`. (FIX 3)
 * _shared-contract.md §`.diffbook/` directory (asset resolution helper).
 */
export function resolveAsset(ref: string | undefined, base: string | undefined): string | undefined {
  if (!ref) return undefined;
  if (/^(https?:)?\/\//.test(ref) || ref.startsWith('/')) return ref;
  const prefix = (base ?? '/').replace(/\/+$/, '');
  const clean = ref
    .replace(/^\.\//, '')
    .replace(/^\//, '')
    .replace(/^public\//, '');
  return `${prefix}/${clean}`;
}
