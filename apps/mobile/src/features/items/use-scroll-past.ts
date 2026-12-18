import { useCallback } from 'react';
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Tells when a list has scrolled past a point (the chapter card that scrolls with the items).
 *
 * The check runs on the UI thread, so a list can scroll while a row is being dragged; the screen is
 * only woken when the answer changes, not on every frame.
 */
export function useScrollPast(onChange: (past: boolean) => void) {
  const limit = useSharedValue(Infinity);
  const past = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler((event) => {
    const now = event.contentOffset.y > limit.value;
    if (now === past.value) return;
    past.value = now;
    scheduleOnRN(onChange, now);
  });
  return {
    onScroll,
    /** Where the list counts as "past": the bottom of the card, once it has been measured. */
    setLimit: useCallback(
      (y: number): void => {
        limit.set(y);
      },
      [limit],
    ),
    /** The list was rebuilt at the top: forget that it had been scrolled past the point. */
    reset: useCallback((): void => {
      past.set(false);
    }, [past]),
  };
}
