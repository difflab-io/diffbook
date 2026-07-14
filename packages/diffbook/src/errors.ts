import { Data } from 'effect';

export class ConfigError extends Data.TaggedError('ConfigError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export class ContentError extends Data.TaggedError('ContentError')<{
  readonly message: string;
  readonly file?: string;
  readonly cause?: unknown;
}> {}

export class RenderError extends Data.TaggedError('RenderError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export class BuildError extends Data.TaggedError('BuildError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}

export class ExportError extends Data.TaggedError('ExportError')<{
  readonly message: string;
  readonly cause?: unknown;
}> {}
