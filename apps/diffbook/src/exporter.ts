import { spawn } from 'node:child_process';
import path from 'node:path';
import { resolveAppBin } from './app-root.js';

export interface ExportOptions {
  project?: string | boolean;
  out: string;
  base: string;
}

export function normalizeBase(base: string): string {
  const prefixed = base.startsWith('/') ? base : `/${base}`;
  return prefixed.endsWith('/') ? prefixed : `${prefixed}/`;
}

function appExporter(): string {
  return resolveAppBin('export.mjs');
}

export async function runExport(options: ExportOptions): Promise<void> {
  if (options.project === undefined) throw new Error('diffbook export requires --project');
  const project = typeof options.project === 'string' ? path.resolve(options.project) : process.cwd();
  const out = path.resolve(options.out);
  const base = normalizeBase(options.base);
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, [appExporter(), '--project', project, '--out', out, '--base', base], {
      stdio: 'inherit',
      env: process.env,
    });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`export failed (exit ${code})`))));
  });
  process.stdout.write(`Static site written to ${out}\n`);
}
