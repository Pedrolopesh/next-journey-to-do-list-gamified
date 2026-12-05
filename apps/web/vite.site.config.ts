import { defineConfig } from 'vite';

// Presentation page at the root of the site. Builds after the lab, into the same folder.
export default defineConfig({
  root: 'src/site',
  // The hosting does the same rewrite: the track list is read from the same origin
  server: {
    proxy: {
      '/audio/manifest.json': {
        target: 'https://audio.next-journey.app',
        changeOrigin: true,
        rewrite: () => '/manifest.json',
      },
    },
  },
  build: { outDir: '../../dist-lab', emptyOutDir: false, assetsDir: 'site' },
});
