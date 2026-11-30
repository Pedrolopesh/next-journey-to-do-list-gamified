import type { Item, ItemType, MeResponse } from '@nextjourney/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { type RefObject, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { isRetryableError, toApiError } from '@/api/errors';
import { queryKeys, useCheckItem, useMe, useUndoCheck } from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { useFeedbackStore } from '@/features/feedback/feedback-store';
import { buildModalQueue } from '@/features/feedback/modal-queue';
import { toast as showToast } from '@/features/feedback/toast-store';
import { useOfflineStore } from '@/features/offline/offline-store';
import { journeyView } from '@/features/qg/journey-progress';
import { journeyKey, useJourneyStore } from '@/features/qg/journey-store';
import { log } from '@/logging';

type Options = { type: ItemType; bannerRef: RefObject<BannerViewHandle | null> };

/**
 * Complete flow of a check (daily, task or habit): vibration, banner right away with the ESTIMATED
 * progress, API call, EXP toast, modal queue and undo. The app does not compute EXP.
 */
export function useCheckFlow({ type, bannerRef }: Options) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const check = useCheckItem(type);
  const undo = useUndoCheck();
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Every check/undo error also becomes a toast (the inline message stays on the list)
  useEffect(() => {
    if (error) showToast.error(error);
  }, [error]);
  const resetBanner = useCallback(() => {
    bannerRef.current?.reset();
  }, [bannerRef]);

  /** Where the character is on the journey: the chapter's EXP, or the portal while it was not crossed. */
  const progressOf = useCallback((profile: MeResponse): number => {
    const key = profile.story ? journeyKey(profile.user.id, profile.story.slug) : undefined;
    const shown = key ? useJourneyStore.getState().shownChapter[key] : undefined;
    return journeyView(profile.player, shown).progress;
  }, []);

  /** Moves the character to the position of the fresh profile. The portal is up to the screen's banner. */
  const moveHero = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.me });
    const fresh = queryClient.getQueryData<MeResponse>(queryKeys.me);
    if (!fresh) return;
    bannerRef.current?.send({
      v: 1,
      type: 'ITEM_CHECKED',
      payload: { progress: progressOf(fresh) },
    });
  }, [bannerRef, progressOf, queryClient]);

  /** `onRefused`: the server said no, so whatever the screen showed ahead of the answer goes back. */
  const handleCheck = useCallback(
    (item: Item, onRefused?: () => void) => {
      setError(null);
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // 1) Banner right away: the character celebrates at the current position (the new one comes with the response)
      if (me) {
        bannerRef.current?.send({
          v: 1,
          type: 'ITEM_CHECKED',
          payload: { progress: progressOf(me) },
        });
      }

      // 2) API: the server decides EXP, level, chapter and achievements
      const checkId = randomUUID();
      log.info('check.start', { itemId: item.id, type, checkId });
      // mutateAsync and not mutate: with several checks in flight, React Query only calls the callbacks
      // given to `mutate` for the last one, and the others would be lost (offline queue included)
      void check.mutateAsync({ itemId: item.id, checkId }).then(
        (result) => {
          log.info('check.success', {
            itemId: item.id,
            checkId,
            expGained: result.expGained,
            chapterCompleted: result.chapterCompleted,
            levelUp: result.leveledUp,
          });
          useFeedbackStore.getState().rememberCheck(item.id, checkId);
          setToast(t('feedback.expToast', { exp: result.expGained, coins: result.coinsGained }));

          const { now, afterBanner } = buildModalQueue(result);
          const modals = [...now, ...afterBanner];
          const { hold, enqueue } = useFeedbackStore.getState();
          // A chapter ended and the story goes on: the banner crosses the portal before the modals
          if (result.completedChapter && !result.completedChapter.storyCompleted) hold(modals);
          else enqueue(modals);
          void moveHero();
        },
        (cause: unknown) => {
          // No network: stores in the queue and goes on (syncs by itself when the connection returns)
          log.warn('check.error', {
            itemId: item.id,
            checkId,
            code: toApiError(cause)?.code,
            retryable: isRetryableError(cause),
          });
          if (isRetryableError(cause)) {
            useOfflineStore
              .getState()
              .add({ itemId: item.id, type, checkId, queuedAt: Date.now() });
            useFeedbackStore.getState().rememberCheck(item.id, checkId);
            setToast(t('feedback.queuedOffline'));
            return;
          }
          const code = toApiError(cause)?.code;
          setError(
            code === 'ALREADY_CHECKED' || code === 'ALREADY_COMPLETED'
              ? t('feedback.alreadyDone')
              : t('feedback.checkFailed'),
          );
          resetBanner();
          onRefused?.();
        },
      );
    },
    [bannerRef, check, me, moveHero, progressOf, resetBanner, t, type],
  );

  const handleUndo = useCallback(
    (item: Item, checkId: string) => {
      setError(null);
      log.info('check.undo', { itemId: item.id, checkId });
      // Check still in the queue (never reached the server): just take it out of the queue
      if (useOfflineStore.getState().queue.some((queued) => queued.checkId === checkId)) {
        useOfflineStore.getState().remove([checkId]);
        useFeedbackStore.getState().forgetCheck(item.id, checkId);
        void queryClient.invalidateQueries({ queryKey: ['items'] });
        showToast.success(t('feedback.undone'));
        return;
      }
      void undo.mutateAsync({ itemId: item.id, checkId }).then(
        // EXP never goes back: the character stays where it is and only the coins decrease (yellow notice)
        (result) => {
          useFeedbackStore.getState().forgetCheck(item.id, checkId);
          const lost = Math.max(0, -result.coinsGained);
          if (lost > 0) showToast.warning(t('feedback.undoneCoins', { coins: lost }));
          else showToast.info(t('feedback.undoneNoCoins'));
        },
        (cause: unknown) => {
          useFeedbackStore.getState().forgetCheck(item.id, checkId);
          // Already unchecked (repeated tap): the result is the expected one, not an error
          if (toApiError(cause)?.code === 'CHECK_ALREADY_REVERTED')
            showToast.info(t('feedback.undone'));
          else setError(t('feedback.undoFailed'));
        },
      );
    },
    [queryClient, t, undo],
  );

  return { handleCheck, handleUndo, toast, setToast, error, setError };
}
