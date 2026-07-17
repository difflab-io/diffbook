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
 * - Otherwise it's a path to a committed asset under `.diffbook/public/`, served at `<base>/<name>`.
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
    .replace(/^public\//, '');
  return `${prefix}/${clean}`;
}
