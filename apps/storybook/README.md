# Storybook (design system of the app)

The components of `apps/mobile`, shown one by one in the browser: tokens (colors, type, spacing, radius, the ledge of the pressed-key edge), buttons, inputs, loading and empty states, the gamified pieces (indicators, categories, pixel art, story cards).

The stories import the app's own sources through the same `@/` paths, so what is shown here is what ships. Nothing is copied.

## Run

```
pnpm --filter @nextjourney/storybook dev     # http://localhost:6006
pnpm --filter @nextjourney/storybook build   # static site in apps/storybook/dist
```

## How it works

- Framework: `@storybook/react-native-web-vite` (React Native Web on Vite). The stories live in `stories/`, the setup in `.storybook/`.
- `.storybook/main.ts` points `@` to `apps/mobile/src` and replaces the native-only modules with stand-ins from `.storybook/mocks/` (`expo-router`, `expo-haptics`, `expo-audio`, the asset registry and the sound module of `react-native-svg`). Stories draw components; there is no navigator, no API and no device.
- `.storybook/preview.tsx` loads the pt-BR texts (`@/i18n`) and the dark canvas; the pixel font is served from the `@expo-google-fonts/pixelify-sans` package.

## Adding a story

1. Create `stories/<group>.stories.tsx` and import the component with `@/components/...`.
2. Give it props that need no server. A component that reads the API (`useMe`, `useItems`) is not a story: split the part that only draws, or wrap it in a provider in the decorator.
3. Run `pnpm --filter @nextjourney/storybook typecheck lint`.

A component that imports another native module needs a stand-in in `.storybook/mocks/` and an alias in `main.ts`.
