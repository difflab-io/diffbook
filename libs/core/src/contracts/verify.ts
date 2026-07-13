// libs/core/src/contracts/verify.ts — override contract preservation.
// Three layers, strongest-available first:
//  1. Documented typed re-export pattern (exported .svelte imports <Name>Props) —
//     makes `svelte-check` (mise run lint) catch prop drift authoritatively.
//  2. verifyOverrides(): build-time best-effort structural check -> Diagnostic[].
//  3. assertProps(): dev-only runtime prop-shape assertion (guaranteed fallback).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve, basename } from 'node:path';
import type { SlotName } from './index.js';

/**
 * Required prop keys per slot, derived from the shared-contract *Props interfaces.
 * (Optional props are omitted; only keys whose absence breaks the contract.)
 */
export const REQUIRED_PROPS: Record<SlotName, string[]> = {
  Sidebar: ['nav', 'currentPath'],
  Navbar: ['title', 'nav', 'showSearch'],
  Hero: ['title'],
  Card: ['title'],
  TableOfContent: ['headings'],
  CodeBlock: ['code'],
  Search: [],
};

export interface Diagnostic {
  file: string;
  slot: string;
  severity: 'error' | 'warning';
  message: string;
}

/**
 * Documented typed re-export pattern an exported component MUST follow:
 *
 *   <script lang="ts">
 *     import type { SidebarProps } from "diffbook-core/contracts";
 *     let { nav, currentPath }: SidebarProps = $props();
 *   </script>
 *
 * This lets `svelte-check` / tsc flag any drift from the contract at lint time.
 */
export const TYPED_REEXPORT_HINT =
  'exported component should `import type { <Name>Props } from "diffbook-core/contracts"` and type `$props()` with it';

/**
 * Dev-only runtime prop-shape assertion. Overrides (and defaults) may call this
 * to warn when a required contract key is missing. No-op outside dev.
 */
export function assertProps(name: SlotName, props: Record<string, unknown>): void {
  // import.meta.env.DEV is inlined by Vite/Astro; guard for non-Vite runtimes.
  const dev =
    typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV === true;
  if (!dev) return;
  const required = REQUIRED_PROPS[name] ?? [];
  const missing = required.filter((k) => !(k in props));
  if (missing.length > 0) {
    console.warn(
      `diffbook: component override "${name}" is missing required prop(s): ${missing.join(', ')}. ` +
        `Exported components must preserve the ${name}Props contract.`,
    );
  }
}

/**
 * Build-time best-effort contract check over cwd/.diffbook/components/*.svelte.
 * Returns diagnostics (does not throw). The authoritative type check is
 * `svelte-check` (mise run lint); this surfaces structural/contract issues early.
 */
export function verifyOverrides(
  cwd: string,
  opts: {
    readFn?: (p: string) => string;
    existsFn?: (p: string) => boolean;
    listFn?: (dir: string) => string[];
  } = {},
): Diagnostic[] {
  const readFn = opts.readFn ?? ((p: string) => readFileSync(p, 'utf-8'));
  const existsFn = opts.existsFn ?? existsSync;
  const listFn = opts.listFn ?? ((dir: string) => readdirSync(dir));
  const dir = resolve(cwd, '.diffbook', 'components');
  if (!existsFn(dir)) return [];

  const diagnostics: Diagnostic[] = [];
  const files = listFn(dir).filter((f) => f.endsWith('.svelte'));
  for (const file of files) {
    const slot = basename(file, '.svelte');
    const full = resolve(dir, file);
    if (!(slot in REQUIRED_PROPS)) {
      diagnostics.push({
        file: full,
        slot,
        severity: 'error',
        message: `"${slot}" is not a known diffbook slot; expected one of ${Object.keys(REQUIRED_PROPS).join(', ')}`,
      });
      continue;
    }
    const source = readFn(full);
    // Check for the typed re-export pattern: import type { <Slot>Props } from "diffbook-core/contracts"
    // Also accept from "diffbook-core" (barrel) for forward compatibility.
    const importsPropsType = new RegExp(
      `import\\s+type\\s*\\{[^}]*\\b${slot}Props\\b[^}]*\\}\\s*from\\s*['"]diffbook-core(?:/contracts)?['"]`,
    ).test(source);
    if (!importsPropsType) {
      diagnostics.push({
        file: full,
        slot,
        severity: 'warning',
        message: `${slot} override does not import "${slot}Props" from diffbook-core/contracts — ${TYPED_REEXPORT_HINT}`,
      });
    }
  }
  return diagnostics;
}
