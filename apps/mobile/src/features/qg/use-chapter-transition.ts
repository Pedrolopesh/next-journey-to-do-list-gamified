import { type RefObject, useCallback, useEffect, useRef } from 'react';

import type { BannerViewHandle } from '@/banner/banner-view';
import { useFeedbackStore } from '@/features/feedback/feedback-store';

import { useJourneyStore } from './journey-store';

/** If the banner does not confirm the crossing, the new chapter shows up anyway after this deadline. */
export const TRANSITION_FALLBACK_MS = 9000;

type Options = {
  bannerRef: RefObject<BannerViewHandle | null>;
  /** The journey banner of this screen is ready, in focus and has a portal to cross. */
  active: boolean;
  journeyKey: string | undefined;
  chapter: number | undefined;
};

/**
 * Sends the character through the portal once per completed chapter, no matter how many checks arrive
 * meanwhile. Returns what to call when the banner answers that the crossing ended.
 */
export function useChapterTransition({ bannerRef, active, journeyKey, chapter }: Options) {
  const running = useRef<{ key: string; chapter: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const finish = useCallback(() => {
    clearTimeout(timer.current);
    const crossed = running.current;
    if (!crossed) return;
    running.current = null;
    useJourneyStore.getState().settle(crossed.key, crossed.chapter);
    useFeedbackStore.getState().release();
  }, []);

  useEffect(() => {
    if (!active || running.current || !journeyKey || chapter === undefined) return;
    running.current = { key: journeyKey, chapter };
    bannerRef.current?.send({
      v: 1,
      type: 'CHAPTER_COMPLETED',
      payload: { nextSceneKey: `${journeyKey.split(':')[1]}-chapter-${chapter}` },
    });
    timer.current = setTimeout(finish, TRANSITION_FALLBACK_MS);
  }, [active, bannerRef, chapter, finish, journeyKey]);

  // Leaving the screen in the middle of a crossing: it counts as done
  useEffect(() => finish, [finish]);

  return finish;
}
