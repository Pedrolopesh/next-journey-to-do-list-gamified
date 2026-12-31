import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import simpleImportSort from 'eslint-plugin-simple-import-sort';

// Rules that do not depend on the typescript-eslint plugin. Used by the base and by the Expo app
// (eslint-config-expo ships its own typescript-eslint instance, and two instances conflict).
export default defineConfig(
  {
    // Temporary files a build writes and deletes next to its config (tsup, Vite): the lint of the same package can
    // run at the same time and must not try to read them.
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/.turbo/**',
      '**/node_modules/**',
      '**/*.config.bundled_*',
      '**/*.config.*.timestamp-*',
    ],
  },
  {
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'no-console': 'error',
    },
  },
  prettier,
);
