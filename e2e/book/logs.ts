import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export type E2eLogStream = 'cli' | 'server' | 'browser';
export type E2eLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface E2eLogWriter {
  append(stream: E2eLogStream, level: E2eLogLevel, message: string, fields?: Record<string, unknown>): Promise<void>;
}

const BADGE: Record<E2eLogLevel, string> = {
  debug: '🔍 DEBUG',
  info: 'ℹ️ INFO',
  warn: '⚠️ WARN',
  error: '❌ ERROR',
};

// Strip ANSI escape sequences so retained .pretty.log files stay clean in editors and diffs.
// eslint-disable-next-line no-control-regex
const ANSI_ESCAPE = /\x1B\[[0-9;?]*[ -/]*[@-~]/g;

export function stripAnsi(input: string): string {
  return input.replace(ANSI_ESCAPE, '');
}

export async function createLogWriter(outputDir: string): Promise<E2eLogWriter> {
  await mkdir(outputDir, { recursive: true });
  const streams: E2eLogStream[] = ['cli', 'server', 'browser'];
  for (const stream of streams) {
    await writeFile(path.join(outputDir, `${stream}.log`), '', 'utf8');
    await writeFile(path.join(outputDir, `${stream}.pretty.log`), '', 'utf8');
  }

  return {
    async append(stream, level, message, fields) {
      const timestamp = new Date().toISOString();
      const cleanMessage = stripAnsi(message).trimEnd();
      const record: Record<string, unknown> = {
        timestamp,
        level,
        stream,
        message: cleanMessage,
        ...(fields ? { fields } : {}),
      };
      const rawLine = `${JSON.stringify(record)}\n`;
      const fieldText = fields ? ` ${stripAnsi(JSON.stringify(fields))}` : '';
      const prettyLine = `${BADGE[level]}|${timestamp}: ${cleanMessage}${fieldText}\n`;
      await Promise.all([
        appendFile(path.join(outputDir, `${stream}.log`), rawLine, 'utf8'),
        appendFile(path.join(outputDir, `${stream}.pretty.log`), prettyLine, 'utf8'),
      ]);
    },
  };
}
