import Constants from 'expo-constants';
import type { ReactElement, ReactNode } from 'react';

import { isExpoGo } from '@/features/auth/social-id-token';

type ObserveModule = typeof import('expo-observe');

type Fallback = ReactElement | ((props: { resetError: () => void }) => ReactNode);

// Expo Observe is a native module: Expo Go does not have it, and loading it there would crash the
// app at startup. Development builds stay out too, so their sessions and crashes never mix with
// the store builds in the dashboard. Everything below turns into a no-op when it is off.
const enabled = !isExpoGo && Constants.expoConfig?.extra?.appVariant === 'production';
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a static import would load it in Expo Go
const observe: ObserveModule | null = enabled ? (require('expo-observe') as ObserveModule) : null;

/** Turns on the per-route timings. Must run at module scope, once, before any screen mounts. */
export function configureObserve(): void {
  observe?.Observe.configure({ integrations: { 'expo-router': true } });
}

/** Measures the first render and records render errors; `fallback` replaces the app after one. */
export function ObservedRoot({ children, fallback }: { children: ReactNode; fallback: Fallback }) {
  if (!observe) return <>{children}</>;
  const { ObserveRoot } = observe;
  return <ObserveRoot errorBoundaryFallback={fallback}>{children}</ObserveRoot>;
}

const noMarker = { markInteractive: undefined };

/** `markInteractive` scoped to the screen it is read in (undefined when Observe is off). */
export const useInteractiveMarker: () => {
  markInteractive: (() => void | Promise<void>) | undefined;
} = observe ? observe.useObserve : () => noMarker;
