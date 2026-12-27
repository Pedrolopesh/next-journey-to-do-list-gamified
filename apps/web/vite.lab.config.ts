import { readFileSync } from 'node:fs';

import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

import { legalPagesPlugin } from './legal-pages';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string;
};

// Lab-only build (lab.html), to publish as a static review site, with the public pages of the product
// (account deletion, support and legal texts).
// Does not affect the banner build that goes to the app.
export default defineConfig({
  plugins: [
    viteSingleFile(),
    legalPagesPlugin(process.env.LEGAL_CONTACT_EMAIL, process.env.EXPO_PUBLIC_API_URL),
  ],
  define: { __BANNER_VERSION__: JSON.stringify(pkg.version) },
  build: {
    outDir: 'dist-lab',
    emptyOutDir: true,
    rollupOptions: { input: 'lab.html' },
  },
});
