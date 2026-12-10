import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { chooseStory } from '@/api/endpoints';
import { queryKeys, useStories } from '@/api/queries';
import { Button } from '@/components/button';
import { OnboardingScreen } from '@/components/onboarding-screen';
import { ErrorState, SkeletonList } from '@/components/states';
import { StoryCards, StoryDetailsModal } from '@/components/story-cards';
import { playSfx } from '@/features/audio/sfx';
import { useMusicPreview } from '@/features/audio/use-music-preview';
import { useSplit } from '@/features/desktop/entry-column';
import { describeError } from '@/features/feedback/error-message';
import { useAction } from '@/features/feedback/use-action';
import { useOnboardingFlow } from '@/features/onboarding/flow-store';

/** Story choice: cards with the scenery, name and description; "i" opens a sample of the story. */
export default function StoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const stories = useStories();
  const [selected, setSelected] = useState<string | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  useMusicPreview(details ?? selected);
  const { run, loading } = useAction({
    name: 'onboarding.story',
    success: t('story.saved'),
    error: (cause) => describeError(cause, t),
  });

  const confirm = async (): Promise<void> => {
    if (!selected) return;
    // The server counts the onboarding as done once the story is chosen; the optional questions
    // that follow keep these screens open until they are answered or skipped.
    useOnboardingFlow.getState().setFinishing(true);
    const ok = await run(async () => {
      await chooseStory(selected);
      await queryClient.invalidateQueries({ queryKey: queryKeys.me });
    });
    if (ok) {
      playSfx('confirm');
      router.replace('/reminders');
    } else useOnboardingFlow.getState().setFinishing(false);
  };

  // Desktop: the six stories fit in a grid, so all are compared at once
  const grid = useSplit() !== null;
  const detailStory = stories.data?.find((story) => story.slug === details);

  return (
    <OnboardingScreen
      wide
      title={t('story.chooseTitle')}
      subtitle={t('story.chooseSubtitle')}
      footer={
        <Button
          label={t('story.confirm')}
          onPress={() => void confirm()}
          loading={loading}
          disabled={!selected}
        />
      }
    >
      {stories.isPending ? (
        <SkeletonList rows={4} />
      ) : stories.isError ? (
        <ErrorState
          message={t('items.load')}
          retryLabel={t('items.retry')}
          onRetry={() => {
            void stories.refetch();
          }}
        />
      ) : (
        <StoryCards
          stories={stories.data}
          selected={selected}
          onSelect={setSelected}
          onInfo={setDetails}
          grid={grid}
        />
      )}

      <StoryDetailsModal
        story={detailStory}
        onClose={() => {
          setDetails(null);
        }}
      />
    </OnboardingScreen>
  );
}
