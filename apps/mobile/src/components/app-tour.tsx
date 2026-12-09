import { router } from 'expo-router';
import { useCallback } from 'react';

import { useMe } from '@/api/queries';
import { GuidedTour } from '@/components/guided-tour';
import { useDesktop, useTablet } from '@/features/desktop/use-desktop';
import {
  DESKTOP_TOUR_STEPS,
  TABLET_TOUR_STEPS,
  TOUR_STEPS,
  type TourStep,
} from '@/features/tour/tour-steps';
import { shouldShowTour, useTourStore } from '@/features/tour/tour-store';

const openStep = (step: TourStep): void => {
  router.navigate(step.route);
};

/** The guided tour wired to the app: when to show it, moving between tabs and remembering it. */
export function AppTour() {
  const { data: me } = useMe();
  const tour = useTourStore();
  const desktop = useDesktop();
  const tablet = useTablet();
  const wide = desktop || tablet;
  const wideSteps = tablet ? TABLET_TOUR_STEPS : DESKTOP_TOUR_STEPS;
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
      // Each layout has its own steps: a resize across them starts the tour over
      key={desktop ? 'desktop' : tablet ? 'tablet' : 'phone'}
      steps={wide ? wideSteps : TOUR_STEPS}
      onOpen={openStep}
      onFinish={finish}
      // The desktop creates in its side panel, already shown by one of the steps
      {...(wide
        ? {}
        : {
            onCreateFirst: () => {
              finish();
              router.push({ pathname: '/item/new', params: { type: 'todo' } });
            },
          })}
    />
  );
}
