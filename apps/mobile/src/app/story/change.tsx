import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, StyleSheet, Text, View } from 'react-native';

import { chooseStory } from '@/api/endpoints';
import { queryKeys, useMe, useStories } from '@/api/queries';
import { BackButton } from '@/components/back-button';
import { Button } from '@/components/button';
import { OnboardingScreen } from '@/components/onboarding-screen';
import { ScreenFrame } from '@/components/screen-frame';
import { ErrorState, SkeletonList } from '@/components/states';
import { StoryCards, StoryDetailsModal } from '@/components/story-cards';
import { StoryChips } from '@/components/story-chips';
import { playSfx } from '@/features/audio/sfx';
import { useMusicPreview } from '@/features/audio/use-music-preview';
import { useDesktop, useWide } from '@/features/desktop/use-desktop';
import { describeError } from '@/features/feedback/error-message';
import { useAction } from '@/features/feedback/use-action';
import { STORY_IMAGES } from '@/features/onboarding/story-art';
import { colors, fontSize, radius, space } from '@/theme';

/** Home → "Mudar história principal": the banner follows the story that is highlighted. */
export default function ChangeStoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const stories = useStories();
  const [picked, setPicked] = useState<string | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  const wide = useWide();
  const desktop = useDesktop();
  // Starts on the story that is active today
  const selected = picked ?? me?.story?.slug ?? null;
  useMusicPreview(details ?? selected);
  const { run, loading } = useAction({
    name: 'story.change',
    success: t('story.saved'),
    error: (cause) => describeError(cause, t),
  });

  const current = stories.data?.find((story) => story.slug === selected);

  const confirm = async (): Promise<void> => {
    if (!selected) return;
    const ok = await run(async () => {
      await chooseStory(selected);
      await queryClient.invalidateQueries({ queryKey: queryKeys.me });
      await queryClient.invalidateQueries({ queryKey: queryKeys.home });
    });
    if (ok) {
      playSfx('confirm');
      // Opened straight from the address bar there is nothing behind it
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }
  };

  // Browser and tablet: the page of the app, with the stories as cards side by side
  if (wide) {
    return (
      <ScreenFrame title={t('story.changeTitle')}>
        <Text style={styles.subtitle}>{t('story.changeSubtitle')}</Text>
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
          <>
            <StoryCards
              stories={stories.data}
              selected={selected}
              onSelect={setPicked}
              onInfo={setDetails}
              grid
              columns={desktop ? 3 : 2}
            />
            <View style={styles.confirm}>
              <Button
                label={t('story.changeConfirm')}
                loading={loading}
                disabled={!selected || selected === me?.story?.slug}
                onPress={() => void confirm()}
              />
            </View>
            <StoryDetailsModal
              story={stories.data.find((story) => story.slug === details)}
              onClose={() => {
                setDetails(null);
              }}
            />
          </>
        )}
      </ScreenFrame>
    );
  }

  return (
    <OnboardingScreen
      hideBack
      preview={
        <View>
          <Image
            source={selected ? STORY_IMAGES[selected] : undefined}
            style={styles.banner}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
          <View style={styles.back}>
            <BackButton overlay />
          </View>
        </View>
      }
      title={t('story.changeTitle')}
      subtitle={t('story.changeSubtitle')}
      footer={
        <Button
          label={t('story.changeConfirm')}
          loading={loading}
          disabled={!selected || selected === me?.story?.slug}
          onPress={() => void confirm()}
        />
      }
    >
      {stories.isPending ? (
        <SkeletonList rows={2} />
      ) : stories.isError ? (
        <ErrorState
          message={t('items.load')}
          retryLabel={t('items.retry')}
          onRetry={() => {
            void stories.refetch();
          }}
        />
      ) : (
        <>
          <StoryChips
            stories={stories.data.map((story) => ({
              slug: story.slug,
              name: story.name,
              color: story.themeColor,
            }))}
            selected={selected}
            onSelect={setPicked}
          />
          {current ? (
            <View style={styles.description}>
              <Text style={[styles.name, { color: current.themeColor }]}>{current.name}</Text>
              <Text style={styles.text}>
                {t(`story.about.${current.slug}`, { defaultValue: current.description })}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </OnboardingScreen>
  );
}

const styles = StyleSheet.create({
  subtitle: { color: colors.text.secondary, fontSize: fontSize[14], marginBottom: space[16] },
  confirm: { width: '100%', maxWidth: 360, marginTop: space[16] },
  banner: { width: '100%', height: 'auto', aspectRatio: 39 / 19 },
  back: { position: 'absolute', left: space[8], top: space[8] },
  description: {
    gap: space[8],
    padding: space[16],
    borderRadius: radius.card,
    backgroundColor: colors.bg.surface,
  },
  name: { fontSize: fontSize[18], fontWeight: '700' },
  text: { color: colors.text.secondary, fontSize: fontSize[14] },
});
