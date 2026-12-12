import chokidar, { type FSWatcher } from 'chokidar';
import { LocalBookSource } from 'diffbook-core';
import { currentSourceMode, resolveSourceContext } from './source-mode';

type Listener = () => void;

let watcher: FSWatcher | undefined;
let starting: Promise<void> | undefined;
const listeners = new Set<Listener>();

async function ensureWatching(): Promise<void> {
  if (watcher) return;
  if (starting) return starting;
  starting = (async () => {
    const context = await resolveSourceContext();
    if (context.mode !== 'project' || !(context.source instanceof LocalBookSource)) return;
    watcher = chokidar.watch(await context.source.docsDirectory(), { ignoreInitial: true, depth: 99 });
    watcher.on('all', (_event, file) => {
      if (!/\.mdx?$/i.test(file)) return;
      for (const notify of listeners) notify();
    });
    watcher.on('error', () => undefined);
  })();
  try {
    await starting;
  } finally {
    starting = undefined;
  }
}

export async function subscribe(listener: Listener): Promise<() => void> {
  if (currentSourceMode() !== 'project') return () => undefined;
  listeners.add(listener);
  await ensureWatching();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && watcher) {
      const active = watcher;
      watcher = undefined;
      void active.close();
    }
  };
}
