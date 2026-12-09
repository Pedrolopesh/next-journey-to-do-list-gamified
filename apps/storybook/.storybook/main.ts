import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { StorybookConfig } from '@storybook/react-native-web-vite';

const here = dirname(fileURLToPath(import.meta.url));
const mobile = resolve(here, '../../mobile');
const requireFromMobile = createRequire(resolve(mobile, 'package.json'));
const fontsPackage = dirname(
  createRequire(import.meta.url).resolve('@expo-google-fonts/pixelify-sans/package.json'),
);

const WEB_EXTENSIONS = [
  '.web.tsx',
  '.web.ts',
  '.web.jsx',
  '.web.js',
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.mjs',
  '.json',
];

/** Sends react-native-svg's native sound module (a TurboModule React Native Web lacks) to a stub. */
const stubSvgSoundModule = {
  name: 'stub-svg-sound-module',
  resolveId(id: string) {
    return id.endsWith('fabric/NativeSvgSoundModule')
      ? resolve(here, 'mocks/svg-sound-module.ts')
      : null;
  },
};

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.tsx'],
  // The pixel font of the app, served to the @font-face of preview-head.html
  staticDirs: [
    { from: resolve(fontsPackage, '500Medium'), to: '/fonts' },
    { from: resolve(fontsPackage, '700Bold'), to: '/fonts' },
  ],
  framework: { name: '@storybook/react-native-web-vite', options: {} },
  core: { disableTelemetry: true },
  viteFinal(viteConfig) {
    viteConfig.resolve ??= {};
    viteConfig.resolve.alias = {
      ...(viteConfig.resolve.alias as Record<string, string> | undefined),
      // The components are the app's own: same sources, same `@/` paths
      '@': resolve(mobile, 'src'),
      // The app's native-only modules are replaced by small stand-ins here
      'expo-router': resolve(here, 'mocks/expo-router.ts'),
      'expo-haptics': resolve(here, 'mocks/expo-haptics.ts'),
      'expo-audio': resolve(here, 'mocks/expo-audio.ts'),
      // The package picks its native files first; the browser build is its `elements.web` file
      'react-native-svg': resolve(
        dirname(requireFromMobile.resolve('react-native-svg/package.json')),
        'lib/module/elements.web.js',
      ),
      // React Native Web's image code asks for the asset registry; here images are plain URLs
      '@react-native/assets-registry/registry': resolve(here, 'mocks/assets-registry.ts'),
      // One copy of React and React Native Web, the app's
      react: dirname(requireFromMobile.resolve('react/package.json')),
      'react-dom': dirname(requireFromMobile.resolve('react-dom/package.json')),
    };
    // Platform files first (`*.web.tsx` beats `*.tsx`), as Metro does for the browser build
    viteConfig.resolve.extensions = WEB_EXTENSIONS;
    viteConfig.optimizeDeps = {
      ...viteConfig.optimizeDeps,
      rolldownOptions: {
        resolve: { extensions: WEB_EXTENSIONS },
        plugins: [stubSvgSoundModule],
      },
    };
    viteConfig.plugins = [...(viteConfig.plugins ?? []), stubSvgSoundModule];
    viteConfig.server ??= {};
    viteConfig.server.fs = { allow: [resolve(here, '../../..')] };
    return viteConfig;
  },
};

export default config;
