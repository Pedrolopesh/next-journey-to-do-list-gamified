import { useEffect, useRef } from 'react';

import { log } from '@/logging';

import { useInteractiveMarker } from './observe';

/**
 * Tells Expo Observe that the screen is ready to be used. Call it on every screen the app can open
 * on (login, onboarding steps, home): only the first call of a session records the app-wide time to
 * interactive, and each call is also tagged with the route it runs in. It runs once per mount: the
 * marker changes identity when the route or its params change, and that must not mark again.
 */
export function useMarkInteractive(): void {
  const { markInteractive } = useInteractiveMarker();
  // The marker of the first render is the one used: later identities must not mark again
  const first = useRef(markInteractive);
  useEffect(() => {
    // Measuring must never break a screen: a failed mark is only logged
    Promise.resolve(first.current?.()).catch((error: unknown) => {
      log.warn('observe.mark_interactive_failed', {
        message: error instanceof Error ? error.message : String(error),
      });
    });
  }, []);
}
