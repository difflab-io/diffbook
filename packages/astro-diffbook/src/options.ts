import { FileSystem } from '@effect/platform';
import { Effect, ParseResult, Schema } from 'effect';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { ConfigError } from './errors.js';

// Link entry shared by nav / home actions
const LinkItem = Schema.Struct({
  text: Schema.String,
  link: Schema.String,
});

// Self-referential nav node (matches NavNode)
interface NavNodeEncoded {
  readonly label: string;
  readonly link?: string;
  readonly order?: number;
  readonly items?: ReadonlyArray<NavNodeEncoded>;
}
const NavNodeSchema: Schema.Schema<NavNodeEncoded> = Schema.suspend(() =>
  Schema.Struct({
    label: Schema.String,
    link: Schema.optional(Schema.String),
    order: Schema.optional(Schema.Number),
    items: Schema.optional(Schema.Array(NavNodeSchema)),
  }),
);

// Optional banner rendered above the hero on the home page (a Notice).
const HomeNoticeSchema = Schema.Struct({
  variant: Schema.optional(Schema.String),
  title: Schema.optional(Schema.String),
  body: Schema.optional(Schema.String),
});

const HomeSchema = Schema.Struct({
  cover: Schema.optional(Schema.String),
  actions: Schema.optional(Schema.Array(LinkItem)),
  notice: Schema.optional(HomeNoticeSchema),
  author: Schema.optional(Schema.String),
});

/** The canonical typed diffbook options schema (also validates diffbook.yaml). */
export const DiffbookConfigSchema = Schema.Struct({
  title: Schema.String,
  tagline: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  favicon: Schema.optional(Schema.String),
  logo: Schema.optional(Schema.String),
  contentPath: Schema.optionalWith(Schema.String, { default: () => './book' }),
  base: Schema.optional(Schema.String),
  srcExclude: Schema.optional(Schema.Array(Schema.String)),
  home: Schema.optionalWith(HomeSchema, { default: () => ({}) }),
  theme: Schema.optionalWith(Schema.String, { default: () => 'default' }),
  themePicker: Schema.optionalWith(Schema.Boolean, { default: () => false }),
  styles: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.String })),
  github: Schema.optional(Schema.String),
  badge: Schema.optional(Schema.String),
  nav: Schema.optional(Schema.Array(LinkItem)),
  sidebar: Schema.optionalWith(Schema.Union(Schema.Literal('auto'), Schema.Array(NavNodeSchema)), {
    default: () => 'auto' as const,
  }),
});

/** The typed, declarative options object passed to `diffbook({...})`. */
export type DiffbookOptions = Schema.Schema.Type<typeof DiffbookConfigSchema>;
/** The un-decoded (encoded) shape a user writes in astro.config — all defaults optional. */
export type DiffbookUserOptions = Schema.Schema.Encoded<typeof DiffbookConfigSchema>;

/** Emit the `docs`→`contentPath` deprecation warning at most once per process. */
let warnedDocsDeprecation = false;

/**
 * Back-compat shim: the published `0.7.0` named the content-root option `docs`;
 * it was renamed to `contentPath`. Accept `docs` as a DEPRECATED ALIAS — if a raw
 * config carries `docs` and no `contentPath`, copy it over so old (and old
 * `ed`-generated) configs keep working; a one-time warning points to `contentPath`.
 * The strict schema rejects unknown keys, so `docs` is always removed here.
 * `contentPath` stays canonical and wins when both are present.
 */
function normalizeDeprecatedKeys(raw: unknown): unknown {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return raw;
  const obj = raw as Record<string, unknown>;
  if (!('docs' in obj)) return raw;

  const { docs, ...rest } = obj;
  if (!warnedDocsDeprecation) {
    warnedDocsDeprecation = true;
    console.warn(
      'diffbook: the `docs` option is deprecated — rename it to `contentPath`. ' +
        'Support for `docs` will be removed in a future release.',
    );
  }
  // Only adopt `docs` when `contentPath` is absent and `docs` is a string.
  if (rest['contentPath'] === undefined && typeof docs === 'string') {
    return { ...rest, contentPath: docs };
  }
  return rest;
}

/** Decode an already-parsed object (inline options or parsed YAML) into DiffbookOptions. */
export const parseOptions = (raw: unknown): Effect.Effect<DiffbookOptions, ConfigError> =>
  Schema.decodeUnknown(DiffbookConfigSchema)(normalizeDeprecatedKeys(raw)).pipe(
    Effect.mapError(
      (parseError) =>
        new ConfigError({
          message: ParseResult.TreeFormatter.formatErrorSync(parseError),
          cause: parseError,
        }),
    ),
  );

/** Read cwd/diffbook.yaml, parse YAML, and decode. Effect-based (needs FileSystem). */
export const loadOptionsYaml = (cwd: string): Effect.Effect<DiffbookOptions, ConfigError, FileSystem.FileSystem> =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const path = resolve(cwd, 'diffbook.yaml');
    const text = yield* fs
      .readFileString(path, 'utf8')
      .pipe(Effect.mapError((cause) => new ConfigError({ message: `Failed to read ${path}`, cause })));
    const raw = yield* Effect.try({
      try: () => parseYaml(text) as unknown,
      catch: (cause) => new ConfigError({ message: `Invalid YAML in ${path}`, cause }),
    });
    return yield* parseOptions(raw);
  });

/**
 * Resolve the canonical options. Typed-first: when `inline` options are provided (from
 * astro.config `diffbook({...})`), decode and use them. Otherwise fall back to
 * `diffbook.yaml`. Synchronous — safe to call inside the integration hook.
 * Throws ConfigError-derived Error on validation failure.
 */
export function resolveOptionsSync(inline: DiffbookUserOptions | undefined, cwd: string): DiffbookOptions {
  if (inline !== undefined) {
    return Effect.runSync(parseOptions(inline));
  }
  const path = resolve(cwd, 'diffbook.yaml');
  if (!existsSync(path)) {
    throw new Error(`diffbook: no options passed to diffbook({...}) and no diffbook.yaml found at ${path}`);
  }
  const raw = parseYaml(readFileSync(path, 'utf8')) as unknown;
  return Effect.runSync(parseOptions(raw));
}
