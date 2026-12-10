import { defineConfig } from 'eslint/config';
import globals from 'globals';

import base from './base.js';

// For code with a DOM (banner). The Expo app extends eslint-config-expo on top of the base.
export default defineConfig(base, {
  languageOptions: { globals: globals.browser },
});
