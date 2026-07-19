// packages/astro-diffbook/src/shims/use-sync-external-store-shim.ts
/**
 * ESM shim for all four `use-sync-external-store` subpaths — `.`, `/shim`,
 * `/with-selector`, and `/shim/with-selector`.
 *
 * The upstream package (`use-sync-external-store@1.6.0`) is CommonJS
 * (`module.exports = require(...)`). When Vite serves it un-pre-bundled to the
 * browser as ESM it throws `ReferenceError: module is not defined` and offers no
 * named `useSyncExternalStore` export. Under React 19 the shim is unnecessary:
 * `useSyncExternalStore` is native. This module re-exports the native hook plus a
 * selector variant (`useSyncExternalStoreWithSelector`, which React does NOT
 * provide natively — implemented here per the canonical upstream reference impl).
 * `resolve.alias` in the integration points every use-sync-external-store subpath
 * here, dropping the CJS module from the client graph entirely.
 */
import * as React from 'react';

export const useSyncExternalStore = React.useSyncExternalStore;

export function useSyncExternalStoreWithSelector<Snapshot, Selection>(
  subscribe: (onStoreChange: () => void) => () => void,
  getSnapshot: () => Snapshot,
  getServerSnapshot: undefined | null | (() => Snapshot),
  selector: (snapshot: Snapshot) => Selection,
  isEqual?: (a: Selection, b: Selection) => boolean,
): Selection {
  const instRef = React.useRef<{ hasValue: boolean; value: Selection } | null>(null);
  let inst: { hasValue: boolean; value: Selection };
  if (instRef.current === null) {
    inst = { hasValue: false, value: null as unknown as Selection };
    instRef.current = inst;
  } else {
    inst = instRef.current;
  }

  const [getSelection, getServerSelection] = React.useMemo(() => {
    let hasMemo = false;
    let memoizedSnapshot: Snapshot;
    let memoizedSelection: Selection;
    const memoizedSelector = (nextSnapshot: Snapshot): Selection => {
      if (!hasMemo) {
        hasMemo = true;
        memoizedSnapshot = nextSnapshot;
        const nextSelection = selector(nextSnapshot);
        if (isEqual !== undefined && inst.hasValue) {
          const currentSelection = inst.value;
          if (isEqual(currentSelection, nextSelection)) {
            memoizedSelection = currentSelection;
            return currentSelection;
          }
        }
        memoizedSelection = nextSelection;
        return nextSelection;
      }
      const prevSnapshot = memoizedSnapshot;
      const prevSelection = memoizedSelection;
      if (Object.is(prevSnapshot, nextSnapshot)) {
        return prevSelection;
      }
      const nextSelection = selector(nextSnapshot);
      if (isEqual !== undefined && isEqual(prevSelection, nextSelection)) {
        memoizedSnapshot = nextSnapshot;
        return prevSelection;
      }
      memoizedSnapshot = nextSnapshot;
      memoizedSelection = nextSelection;
      return nextSelection;
    };
    const getSnapshotWithSelector = (): Selection => memoizedSelector(getSnapshot());
    const getServerSnapshotWithSelector =
      getServerSnapshot === undefined || getServerSnapshot === null
        ? undefined
        : (): Selection => memoizedSelector(getServerSnapshot());
    return [getSnapshotWithSelector, getServerSnapshotWithSelector];
  }, [getSnapshot, getServerSnapshot, selector, isEqual]);

  const value = useSyncExternalStore(subscribe, getSelection, getServerSelection as undefined | (() => Selection));

  React.useEffect(() => {
    inst.hasValue = true;
    inst.value = value;
  }, [value]);

  React.useDebugValue(value);
  return value;
}

// Default export mirrors the upstream namespace-object shape so a default-import
// consumer of any aliased subpath still finds the binding it expects — the
// `/shim` subpaths expose `useSyncExternalStore` and the `/with-selector`
// subpaths expose `useSyncExternalStoreWithSelector`. Current consumers use named
// imports, so both are included on the single shared default for completeness.
export default { useSyncExternalStore, useSyncExternalStoreWithSelector };
