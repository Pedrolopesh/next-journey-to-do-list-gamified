import react from '@nextjourney/eslint-config/react';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(
  react,
  // Build output of the review site, Storybook bundle included
  globalIgnores(['dist-lab/**']),
  {
    // Build scripts may use console
    files: ['scripts/**'],
    rules: { 'no-console': 'off' },
  },
);
