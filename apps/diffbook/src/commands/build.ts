import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { Args, Command, Options } from '@effect/cli';
import { NodeContext } from '@effect/platform-node';
import { build as astroBuild } from 'astro';
import { buildInlineConfig } from 'diffbook-core/astro';
import { resolveConfig } from 'diffbook-core/config';
import { BuildError } from 'diffbook-core/errors';
import { Console, Effect } from 'effect';

// `--drafts` -- forward-compat flag; passed through to core config untouched.
const drafts = Options.boolean('drafts').pipe(Options.withDefault(false));

// Optional positional cwd override (defaults to the process cwd).
const dir = Args.text({ name: 'dir' }).pipe(Args.withDefault('.'));

// Pre-resolve the component provider package root from the CLI's own node_modules
// to bridge pnpm strict isolation (diffbook-core can't see diffbook-svelte).
const cliRequire = createRequire(import.meta.url);

// Absolute path to the CLI package's node_modules (dist/commands/build.js -> dist -> pkg root).
const CLI_NODE_MODULES = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'node_modules');

function resolveProviderRoot(provider: string): string {
  return dirname(cliRequire.resolve(`${provider}/package.json`));
}

// diffbook-themes root, resolved from the CLI's node_modules (bridges pnpm isolation).
function resolveThemesRoot(): string {
  return dirname(cliRequire.resolve('diffbook-themes/package.json'));
}

/** Run Pagefind over the built output dir. Wrapped so failures become BuildError. */
const runPagefind = (outDir: string, base: string | undefined) =>
  Effect.tryPromise({
    try: () =>
      new Promise<void>((resolvePromise, rejectPromise) => {
        // base is already baked into the built HTML links; Pagefind indexes the HTML tree as-is
        // (research/astro-no-starlight.md S-Search -- Pagefind is dir-agnostic, `--site <dir>`).
        const args = ['-y', 'pagefind', '--site', outDir];
        if (base && base !== '/') {
          // keep the search bundle path aligned with a non-root deploy base
          args.push('--output-subdir', `${base.replace(/^\/|\/$/g, '')}/pagefind`);
        }
        const child = spawn('npx', args, { stdio: 'inherit' });
        child.on('error', rejectPromise);
        child.on('close', (code) =>
          code === 0 ? resolvePromise() : rejectPromise(new Error(`pagefind exited with code ${code ?? 'null'}`)),
        );
      }),
    catch: (e) => new BuildError({ message: 'Pagefind indexing failed', cause: e }),
  });

export const build = Command.make('build', { drafts, dir }, ({ drafts, dir }) =>
  Effect.gen(function* () {
    const cwd = resolve(process.cwd(), dir);

    // Load + validate diffbook.yaml (core returns Effect<..., ConfigError, FileSystem>).
    const { config } = yield* resolveConfig(cwd).pipe(Effect.provide(NodeContext.layer));
    const cfg = { ...config, drafts } as typeof config & { drafts: boolean };

    const providerRoot = resolveProviderRoot(cfg.componentProvider);
    const themesRoot = resolveThemesRoot();

    yield* Console.log('diffbook: building site...');

    // VERTICAL-SLICE GATE: drive the experimental programmatic Astro build
    // (research/astro-encapsulation.md, astro-no-starlight.md). This retires that risk.
    // The CLI injects @astrojs/svelte since diffbook-core intentionally avoids a hard dep on it.
    const inline = buildInlineConfig({
      cwd,
      config: cfg,
      mode: 'build',
      providerRoot,
      themesRoot,
      callerNodeModules: CLI_NODE_MODULES,
      vitePlugins: [tailwindcss()],
      fsAllow: [CLI_NODE_MODULES],
    });
    inline.integrations = [...(inline.integrations ?? []), svelte()];
    yield* Effect.tryPromise({
      try: () => astroBuild(inline),
      catch: (e) => new BuildError({ message: 'astro build failed', cause: e }),
    });

    const outDir = resolve(cwd, 'dist');
    yield* Console.log('diffbook: indexing search (pagefind)...');
    yield* runPagefind(outDir, config.base);

    yield* Console.log(`diffbook: build complete -> ${outDir}`);
  }),
);
