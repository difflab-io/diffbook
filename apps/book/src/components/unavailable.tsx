/**
 * Full-page fallback shown when a registered book cannot be served — e.g. a Git
 * source that isn't cloned yet (`GitBookUnavailableError`) or a book whose config
 * failed to load. Rendered by the `/` and `/$bookSlug` routes in place of the
 * normal book shell; `message` is the human-readable reason from the loader.
 *
 * TODO: candidate to move under a `layouts/` (shell) slice once the app's lib is
 * reorganised into feature slices (see the themes.ts refactor task).
 */
export function Unavailable({ message }: { message: string }) {
  return <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16 text-muted-foreground">{message}</main>;
}
