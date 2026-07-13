import { Schema } from 'effect';

// Link entry shared by nav / home actions
const LinkItem = Schema.Struct({
  text: Schema.String,
  link: Schema.String,
});

// Self-referential nav node (matches contracts NavNode)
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

const HomeSchema = Schema.Struct({
  title: Schema.optional(Schema.String),
  tagline: Schema.optional(Schema.String),
  cover: Schema.optional(Schema.String),
  toc: Schema.optionalWith(Schema.Boolean, { default: () => true }),
  actions: Schema.optional(Schema.Array(LinkItem)),
});

const PageSchema = Schema.Struct({
  path: Schema.String,
  file: Schema.String,
});

const BookSchema = Schema.Struct({
  name: Schema.String,
  src: Schema.String,
  base: Schema.String,
});

export const DiffbookConfigSchema = Schema.Struct({
  title: Schema.String,
  description: Schema.optional(Schema.String),
  favicon: Schema.optional(Schema.String),
  logo: Schema.optional(Schema.String),
  docs: Schema.optionalWith(Schema.String, { default: () => 'docs' }),
  base: Schema.optional(Schema.String),
  srcExclude: Schema.optional(Schema.Array(Schema.String)),
  home: Schema.optionalWith(HomeSchema, { default: () => ({ toc: true }) }),
  theme: Schema.optionalWith(Schema.String, { default: () => 'default' }),
  themePicker: Schema.optionalWith(Schema.Boolean, { default: () => false }),
  styles: Schema.optional(Schema.Record({ key: Schema.String, value: Schema.String })),
  componentProvider: Schema.optionalWith(Schema.String, {
    default: () => 'diffbook-svelte',
  }),
  github: Schema.optional(Schema.String),
  nav: Schema.optional(Schema.Array(LinkItem)),
  sidebar: Schema.optionalWith(Schema.Union(Schema.Literal('auto'), Schema.Array(NavNodeSchema)), {
    default: () => 'auto' as const,
  }),
  pages: Schema.optional(Schema.Array(PageSchema)),
  books: Schema.optional(Schema.Array(BookSchema)),
});

export type DiffbookConfig = Schema.Schema.Type<typeof DiffbookConfigSchema>;
