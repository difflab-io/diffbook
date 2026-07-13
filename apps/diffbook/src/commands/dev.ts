import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import { Command, Options } from '@effect/cli';
import { NodeContext } from '@effect/platform-node';
import { dev as astroDev } from 'astro';
import { buildInlineConfig } from 'diffbook-core/astro';
import { resolveConfig } from 'diffbook-core/config';
import { BuildError } from 'diffbook-core/errors';
import { Console, Effect } from 'effect';

// --port / --host with documented defaults (_shared-contract.md S-CLI; effect-patterns.md S1).
const port = Options.integer('port').pipe(Options.withDefault(4321));
const host = Options.text('host').pipe(Options.withDefault('localhost'));

const cliRequire = createRequire(import.meta.url);
const CLI_NODE_MODULES = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'node_modules');

function resolveProviderRoot(provider: string): string {
  return dirname(cliRequire.resolve(`${provider}/package.json`));
}

// diffbook-themes root, resolved from the CLI's node_modules (bridges pnpm isolation)
// so the driver can build absolute @import paths to theme CSS files.
function resolveThemesRoot(): string {
  return dirname(cliRequire.resolve('diffbook-themes/package.json'));
}

export const dev = Command.make('dev', { port, host }, ({ port, host }) =>
  Effect.gen(function* () {
    const cwd = process.cwd();
    const { config } = yield* resolveConfig(cwd).pipe(Effect.provide(NodeContext.layer));

    const providerRoot = resolveProviderRoot(config.componentProvider);
    const themesRoot = resolveThemesRoot();

    // Base inline config from the core driver, with the dev server host/port overlaid.
    // The CLI injects @astrojs/svelte + @tailwindcss/vite since diffbook-core
    // intentionally avoids a hard dep on them (CLI owns these under pnpm isolation).
    const inline = buildInlineConfig({
      cwd,
      config,
      mode: 'dev',
      providerRoot,
      themesRoot,
      callerNodeModules: CLI_NODE_MODULES,
      vitePlugins: [tailwindcss()],
      fsAllow: [CLI_NODE_MODULES],
    });
    inline.integrations = [...(inline.integrations ?? []), svelte()];
    const withServer = { ...inline, server: { ...inline.server, port, host } };

    yield* Console.log(`diffbook: starting dev server on http://${host}:${port}`);

    // Astro dev returns a long-lived DevServer { watcher, stop() }; start it at the boundary.
    yield* Effect.tryPromise({
      try: () => astroDev(withServer),
      catch: (e) => new BuildError({ message: 'astro dev failed to start', cause: e }),
    });

    // Keep the process alive until interrupted (NodeRuntime.runMain handles SIGINT/SIGTERM).
    yield* Effect.never;
  }),
);
