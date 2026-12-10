import path from 'node:path';

import common from '@nextjourney/eslint-config/common';
import { defineConfig } from 'eslint/config';
import expo from 'eslint-config-expo/flat.js';

export default defineConfig(
  expo,
  common,
  // .maestro/scripts runs in the Maestro engine (its own globals: http, json), not in Node
  { ignores: ['dist/**', '.expo/**', 'expo-env.d.ts', '.maestro/scripts/**'] },
  {
    // lint-staged runs from the monorepo root: the resolver needs the app tsconfig by absolute
    // path to understand the `@/` alias.
    settings: {
      'import/resolver': {
        typescript: { project: path.join(import.meta.dirname, 'tsconfig.json') },
      },
    },
  },
);
