import { Effect, ParseResult, Schema } from 'effect';
import { ContentError } from '../errors.js';
import { PageFrontmatterSchema, type PageFrontmatter } from './schema.js';

/** Decode raw parsed frontmatter (unknown object) into a validated PageFrontmatter. */
export const parseFrontmatter = (raw: unknown): Effect.Effect<PageFrontmatter, ContentError> =>
  Schema.decodeUnknown(PageFrontmatterSchema)(raw ?? {}).pipe(
    Effect.mapError(
      (parseError) =>
        new ContentError({
          message: ParseResult.TreeFormatter.formatErrorSync(parseError),
          cause: parseError,
        }),
    ),
  );

/**
 * Merge parsed frontmatter over computed defaults.
 * Frontmatter values OVERRIDE computed defaults; a `undefined` frontmatter field
 * leaves the computed default untouched.
 */
export const mergeFrontmatter = (computed: PageFrontmatter, fm: PageFrontmatter): PageFrontmatter => {
  const merged: PageFrontmatter = { ...computed };
  for (const key of Object.keys(fm) as (keyof PageFrontmatter)[]) {
    const value = fm[key];
    if (value !== undefined) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (merged as any)[key] = value;
    }
  }
  return merged;
};
