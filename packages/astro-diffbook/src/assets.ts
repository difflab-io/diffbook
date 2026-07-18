/**
 * Extract the owner (org/user) from a GitHub repository URL.
 * Returns undefined if the URL is not a recognizable GitHub repo URL.
 */
export function githubOwner(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const match = url.match(/^https?:\/\/github\.com\/([^/]+)\/[^/]+/);
  return match?.[1];
}

/**
 * Resolve a favicon/logo/cover reference to a served URL.
 * - An external URL (http/https or protocol-relative //) is used verbatim.
 * - A root-absolute ref (`/favicon.svg`) is base-prefixed so it doesn't 404 under
 *   a GitHub Project Pages `base` (e.g. `/diffbook/favicon.svg`); already-prefixed
 *   refs are left as-is to avoid a double `<base>/<base>` prefix.
 * - Otherwise it names a committed asset in one of the asset dirs (`.diffbook/assets`,
 *   `.diffbook/public`, `<docsRoot>/.assets`), all served at `<base>/<name>`. A leading
 *   `public/`, `assets/`, or `.assets/` segment is stripped so a bare filename works and
 *   older `public/<file>` values keep resolving (back-compat).
 *
 * Back-compat note: the leading-segment strip covers FLAT `public/<file>` only. The
 * vite plugin serves/copies assets by basename (`findAsset`/`writeBundle` are flat),
 * so a nested value like `public/img/logo.svg` would strip to `img/logo.svg` and 404 —
 * nested paths under an asset dir are not supported.
 */
export function resolveAsset(ref: string | undefined, base: string | undefined): string | undefined {
  if (!ref) return undefined;
  if (/^(https?:)?\/\//.test(ref)) return ref;
  const prefix = (base ?? '/').replace(/\/+$/, '');
  if (ref.startsWith('/')) {
    if (!prefix) return ref;
    return ref === prefix || ref.startsWith(prefix + '/') ? ref : `${prefix}${ref}`;
  }
  const clean = ref
    .replace(/^\.\//, '')
    .replace(/^\//, '')
    .replace(/^(public|\.assets|assets)\//, '');
  return `${prefix}/${clean}`;
}
