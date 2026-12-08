import type { CharacterLayers, TimeOfDay } from '@nextjourney/contracts';
import { useMemo } from 'react';

import { useMe } from '@/api/queries';
import { BannerView, type InitMessage, QG_ASPECT_RATIO } from '@/banner/banner-view';
import { TallScene } from '@/components/desktop/tall-scene';
import { useArtPanel } from '@/features/desktop/entry-column';
import { DEFAULT_SCENARIO, type Direction, isStoryScenario } from '@/features/qg/options';
import { useQgPrefs } from '@/features/qg/qg-store';
import { useTimeOfDay } from '@/features/qg/use-time-of-day';

/**
 * The moment of the day a preview starts at: the one chosen for the QG, but always by day while
 * there is no story yet (the cabin at night hides the character).
 */
export function useDefaultPreviewTime(): TimeOfDay {
  const { data: me } = useMe();
  const { timeMode } = useQgPrefs();
  const time = useTimeOfDay(timeMode);
  return isStoryScenario(me?.story?.slug) ? time : 'afternoon';
}

type Props = {
  layers: CharacterLayers;
  /** Camera on the character (the screens that edit the appearance); off shows the whole HQ. */
  closeUp?: boolean;
  /** Moment of the day; by default the one of `useDefaultPreviewTime`. */
  time?: TimeOfDay;
  /** Side the character faces; the front by default. */
  direction?: Direction;
};

/**
 * Character preview in the HQ of the chosen story (the cabin while there is none); changes right away
 * with the appearance, the time and the side.
 */
export function CharacterPreview({ layers, closeUp = true, time, direction = 'down' }: Props) {
  const { data: me } = useMe();
  const defaultTime = useDefaultPreviewTime();
  const panel = useArtPanel();
  // Filling the desktop side, the whole room is already big enough
  const near = closeUp && !panel;
  const shownTime = time ?? defaultTime;
  const story = me?.story?.slug;
  const scenario = isStoryScenario(story) ? story : DEFAULT_SCENARIO;
  const initMessage = useMemo<InitMessage>(
    () => ({
      v: 1,
      type: 'INIT',
      payload: {
        scene: 'qg',
        character: layers,
        sceneKey: scenario,
        progress: 0,
        timeOfDay: shownTime,
        closeUp: near,
        direction,
      },
    }),
    [layers, scenario, shownTime, near, direction],
  );
  const view = <BannerView initMessage={initMessage} aspectRatio={QG_ASPECT_RATIO} />;
  return panel ? <TallScene panel={panel}>{view}</TallScene> : view;
}
