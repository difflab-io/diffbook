import { createRequire } from 'node:module';

// Read the CLI's own version from package.json for `Command.run`'s `version` field.
// createRequire lets an ESM module load JSON relative to its own URL without an import assertion.
const require = createRequire(import.meta.url);
const pkg = require('../package.json') as { version: string };

export const version: string = pkg.version;
