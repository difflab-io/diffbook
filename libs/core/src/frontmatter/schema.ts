import { Schema } from 'effect';

export const PageFrontmatterSchema = Schema.Struct({
  title: Schema.optional(Schema.String),
  date: Schema.optional(Schema.String),
  author: Schema.optional(Schema.String),
  order: Schema.optional(Schema.Number),
  hidden: Schema.optional(Schema.Boolean),
  draft: Schema.optional(Schema.Boolean),
  cover: Schema.optional(Schema.String),
  slug: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
});

export type PageFrontmatter = Schema.Schema.Type<typeof PageFrontmatterSchema>;
