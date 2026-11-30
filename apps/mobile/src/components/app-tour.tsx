import { router } from 'expo-router';
import { useCallback } from 'react';

import { useMe } from '@/api/queries';
import { GuidedTour } from '@/components/guided-tour';
import { TOUR_STEPS, type TourStep } from '@/features/tour/tour-steps';
import { shouldShowTour, useTourStore } from '@/features/tour/tour-store';

const openStep = (step: TourStep): void => {
  router.navigate(step.route);
};

/** The guided tour wired to the app: when to show it, moving between tabs and remembering it. */
export function AppTour() {
  const { data: me } = useMe();
  const tour = useTourStore();
  // After the intro, the character and the story are done, the app shows its guided tour once
  const ready = Boolean(me?.onboarding.hasCharacter && me.onboarding.hasStory);
  const userId = me?.user.id;
  const complete = tour.complete;
  const finish = useCallback(() => {
    if (!userId) return;
    complete(userId);
    router.navigate('/');
  }, [complete, userId]);

  if (!ready || !userId || !shouldShowTour(tour, userId)) return null;

  return (
    <GuidedTour
      steps={TOUR_STEPS}
      onOpen={openStep}
      onFinish={finish}
      onCreateFirst={() => {
        finish();
        router.push({ pathname: '/item/new', params: { type: 'todo' } });
      }}
    />
  );
}
