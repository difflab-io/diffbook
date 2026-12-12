import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
  // SvelteKit app and UI library — browser globals.
  {
    files: ['apps/**/*.ts', 'libs/ui/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
  },
  {
    ignores: ['**/dist/', '**/vendor/', '**/node_modules/', '**/.svelte-kit/', '**/.output/', '**/build/'],
  },
);
