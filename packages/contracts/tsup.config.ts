import { defineConfig } from 'tsup';

// ESM + CJS: NestJS runs on CommonJS; Metro and Vite read ESM.
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
});
