import { defineConfig } from 'vite';

// Presentation page at the root of the site. Builds after the lab, into the same folder.
export default defineConfig({
  root: 'src/site',
  build: { outDir: '../../dist-lab', emptyOutDir: false, assetsDir: 'site' },
});
