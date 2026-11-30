import type { CharacterLayers } from '@nextjourney/contracts';
import { useMemo } from 'react';

import { useMe } from '@/api/queries';
import { BannerView, type InitMessage, QG_ASPECT_RATIO } from '@/banner/banner-view';
import { DEFAULT_SCENARIO, isStoryScenario } from '@/features/qg/options';
import { useQgPrefs } from '@/features/qg/qg-store';
import { useTimeOfDay } from '@/features/qg/use-time-of-day';

type Props = {
  layers: CharacterLayers;
  /** Camera on the character (the screens that edit the appearance); off shows the whole HQ. */
  closeUp?: boolean;
};

/**
 * Character preview in the HQ of the chosen story (the cabin while there is none); changes right away
 * with the appearance and the time.
 */
export function CharacterPreview({ layers, closeUp = true }: Props) {
  const { data: me } = useMe();
  const { timeMode } = useQgPrefs();
  const time = useTimeOfDay(timeMode);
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
        timeOfDay: time,
        closeUp,
      },
    }),
    [layers, scenario, time, closeUp],
  );
  return <BannerView initMessage={initMessage} aspectRatio={QG_ASPECT_RATIO} />;
}
