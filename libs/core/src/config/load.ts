import { FileSystem } from '@effect/platform';
import { Effect, ParseResult, Schema } from 'effect';
import { resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { ConfigError } from '../errors.js';
import { DiffbookConfigSchema, type DiffbookConfig } from './schema.js';

/** Decode already-parsed YAML data into a validated DiffbookConfig. */
export const parseConfig = (raw: unknown): Effect.Effect<DiffbookConfig, ConfigError> =>
  Schema.decodeUnknown(DiffbookConfigSchema)(raw).pipe(
    Effect.mapError(
      (parseError) =>
        new ConfigError({
          message: ParseResult.TreeFormatter.formatErrorSync(parseError),
          cause: parseError,
        }),
    ),
  );

/** Read cwd/diffbook.yaml, parse YAML, and decode into a DiffbookConfig. */
export const loadConfig = (cwd: string): Effect.Effect<DiffbookConfig, ConfigError, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = resolve(cwd, 'diffbook.yaml');
    const text = yield* fs.readFileString(path, 'utf8').pipe(
      Effect.mapError(
        (cause) =>
          new ConfigError({
            message: `Failed to read ${path}`,
            cause,
          }),
      ),
    );
    const raw = yield* Effect.try({
      try: () => parseYaml(text) as unknown,
      catch: (cause) => new ConfigError({ message: `Invalid YAML in ${path}`, cause }),
    });
    return yield* parseConfig(raw);
  });

export interface ResolvedConfig {
  readonly config: DiffbookConfig;
  readonly docsDir: string;
  readonly cwd: string;
}

/** Load + validate config and resolve the docs directory against cwd. */
export const resolveConfig = (cwd: string): Effect.Effect<ResolvedConfig, ConfigError, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const config = yield* loadConfig(cwd);
    const docsDir = resolve(cwd, config.docs);
    return { config, docsDir, cwd };
  });
