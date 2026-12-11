// Copies the static Storybook build into the review site, served at /storybook.
import { cpSync, existsSync } from 'node:fs';

const source = new URL('../../storybook/dist', import.meta.url);
if (!existsSync(source)) {
  throw new Error('Storybook build not found: run the storybook build first');
}
cpSync(source, new URL('../dist-lab/storybook', import.meta.url), { recursive: true });
console.log('storybook copied to dist-lab/storybook');
