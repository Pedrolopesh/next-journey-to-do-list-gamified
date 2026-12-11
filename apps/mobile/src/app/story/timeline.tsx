import { IconCheck, IconChevronRight, IconLock } from '@tabler/icons-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { chooseStory } from '@/api/endpoints';
import { toApiError } from '@/api/errors';
import { refreshGameData, useMe, useStories, useStoryTimeline } from '@/api/queries';
import { Button } from '@/components/button';
import { ChapterReader } from '@/components/chapter-reader';
import { DesktopStory } from '@/components/desktop/desktop-story';
import { ErrorState, SkeletonList } from '@/components/states';
import { TabScreen } from '@/components/tab-screen';
import { playSfx } from '@/features/audio/sfx';
import { useMusicPreview } from '@/features/audio/use-music-preview';
import { useShell } from '@/features/desktop/shell-context';
import { useAction } from '@/features/feedback/use-action';
import { colors, fontSize, mix, pixelText, radius, rgba, space } from '@/theme';

/** Thickness of the "ledge" under the story cards and the "Ler" buttons (quest-style buttons). */
const CARD_LEDGE = 5;
const CARD_SUNK = 2;
const READ_LEDGE = 4;

/**
 * My story (RF-29): the journey banner on top, the stories (one per scenery) to pick from
 * and the chapters of the selected story. Completed ones with a check, the current one with a border and progress,
 * future ones with a padlock. Each level gained in the active story completes a chapter; each story's is saved.
 */
export default function TimelineScreen() {
  useEffect(() => {
    playSfx('open');
  }, []);
  const { t } = useTranslation();
  const desktop = useShell() !== null;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const stories = useStories();
  const activeSlug = me?.story?.slug ?? null;
  const [picked, setPicked] = useState<string | null>(null);
  // Chapter being read: takes the place of the screen content until the person goes back. The
  // chapter completion modal opens this screen straight on it.
  const params = useLocalSearchParams<{ chapter?: string }>();
  const [reading, setReading] = useState<number | null>(() => Number(params.chapter) || null);
  const slug = picked ?? activeSlug ?? stories.data?.[0]?.slug ?? null;
  const timeline = useStoryTimeline(slug);
  const selected = stories.data?.find((story) => story.slug === slug);
  useMusicPreview(slug);
  const chapters = timeline.data?.chapters ?? [];
  const openChapter = chapters.find((chapter) => chapter.number === reading && chapter.text);
  const nextChapter = chapters.find((chapter) => chapter.number === (reading ?? 0) + 1);

  const { run, loading } = useAction({
    name: 'story.choose',
    success: selected ? t('timeline.storySelected', { name: selected.name }) : t('story.saved'),
    error: (cause) => toApiError(cause)?.message ?? t('timeline.storyFailed'),
  });

  const play = (): Promise<boolean> =>
    run(async () => {
      if (!slug) return;
      await chooseStory(slug);
      refreshGameData(queryClient);
    });

  if (desktop) {
    return (
      <DesktopStory
        stories={stories.data}
        slug={slug}
        chapters={timeline.data?.chapters}
        failed={timeline.isError || stories.isError}
        onRetry={() => {
          void stories.refetch();
          void timeline.refetch();
        }}
        onPickStory={(next) => {
          setPicked(next);
          setReading(null);
        }}
        reading={reading}
        onRead={setReading}
        onPlay={() => void play()}
        playing={loading}
      />
    );
  }

  return (
    <TabScreen
      title={t('profile.myStory')}
      previewStory={slug}
      onBack={() => {
        if (openChapter) setReading(null);
        else router.back();
      }}
      debug={false}
    >
      {/* A new key per chapter: each one opens at its first line */}
      <ScrollView
        key={openChapter?.number ?? 'list'}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {openChapter?.text ? (
          <ChapterReader
            storyName={selected?.name ?? ''}
            number={openChapter.number}
            title={openChapter.title}
            text={openChapter.text}
            hook={openChapter.hook}
            hasNext={nextChapter?.state === 'completed'}
            accent={selected?.themeColor ?? colors.brand.primary}
            onNext={() => {
              if (nextChapter) setReading(nextChapter.number);
            }}
            onClose={() => {
              setReading(null);
            }}
          />
        ) : (
          <>
            <Text style={styles.heading} accessibilityRole="header">
              {t('timeline.pickStory')}
            </Text>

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
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cards}
                showsVerticalScrollIndicator={false}
              >
                {stories.data.map((story) => {
                  const isSelected = story.slug === slug;
                  return (
                    <Pressable
                      key={story.slug}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${t('timeline.storyTab', { name: story.name })}. ${t('timeline.chaptersDone', { done: story.chaptersCompleted, total: story.chapterCount })}${story.isActive ? `. ${t('timeline.activeBadge')}` : ''}`}
                      onPress={() => {
                        setPicked(story.slug);
                        setReading(null);
                      }}
                      style={({ pressed }) => {
                        const sunk = isSelected || pressed;
                        return [
                          styles.storyCard,
                          {
                            backgroundColor: isSelected
                              ? mix(story.themeColor, colors.bg.sunken, 0.45)
                              : colors.bg.surface,
                            borderColor: isSelected
                              ? story.themeColor
                              : mix(story.themeColor, colors.bg.base, 0.3),
                            borderBottomColor: mix(story.themeColor, '#000000', 0.55),
                            borderBottomWidth: sunk ? CARD_SUNK : CARD_LEDGE,
                            // the total height stays the same while the card sinks
                            marginTop: sunk ? CARD_LEDGE - CARD_SUNK : 0,
                          },
                          isSelected && {
                            boxShadow: [
                              {
                                offsetX: 0,
                                offsetY: 0,
                                blurRadius: 14,
                                color: rgba(story.themeColor, 0.55),
                              },
                            ],
                          },
                        ];
                      }}
                    >
                      <Text
                        style={[styles.storyName, { color: story.themeColor }]}
                        numberOfLines={1}
                      >
                        {pixelText(story.name)}
                      </Text>
                      <Text style={styles.storyMeta}>
                        {t('timeline.chaptersDone', {
                          done: story.chaptersCompleted,
                          total: story.chapterCount,
                        })}
                      </Text>
                      {story.isActive ? (
                        <Text style={styles.badge}>{pixelText(t('timeline.activeBadge'))}</Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}

            {selected ? (
              <View style={styles.summary}>
                <Text style={styles.description}>
                  {t(`story.about.${selected.slug}`, { defaultValue: selected.description })}
                </Text>
                {!selected.isActive ? (
                  <Button
                    label={t('timeline.playStory')}
                    loading={loading}
                    onPress={() => void play()}
                  />
                ) : null}
              </View>
            ) : null}

            <Text style={styles.heading} accessibilityRole="header">
              {t('timeline.chapters')}
            </Text>
            {timeline.isPending ? (
              <SkeletonList />
            ) : timeline.isError ? (
              <ErrorState
                message={t('items.load')}
                retryLabel={t('items.retry')}
                onRetry={() => {
                  void timeline.refetch();
                }}
              />
            ) : (
              timeline.data.chapters.map((chapter) => {
                const percent =
                  chapter.expInLevel !== null && chapter.expForNextLevel
                    ? Math.round(Math.min(1, chapter.expInLevel / chapter.expForNextLevel) * 100)
                    : null;
                const readable = chapter.state === 'completed' && chapter.text !== null;
                return (
                  <Pressable
                    key={chapter.number}
                    disabled={!readable}
                    accessibilityRole={readable ? 'button' : undefined}
                    onPress={() => {
                      setReading(chapter.number);
                    }}
                    style={[
                      styles.chapter,
                      chapter.state === 'current' && styles.current,
                      chapter.state === 'locked' && styles.locked,
                    ]}
                    accessibilityLabel={
                      readable
                        ? t('timeline.readChapter', {
                            number: chapter.number,
                            title: chapter.title,
                          })
                        : `${t('timeline.chapter', { number: chapter.number })}: ${chapter.title}. ${t(`timeline.state.${chapter.state}`)}`
                    }
                  >
                    <View style={styles.titleRow}>
                      <View
                        style={[
                          styles.badgeIcon,
                          chapter.state === 'completed' && styles.badgeDone,
                        ]}
                      >
                        {chapter.state === 'completed' ? (
                          <IconCheck size={16} color={colors.text.onPrimary} strokeWidth={2.5} />
                        ) : chapter.state === 'locked' ? (
                          <IconLock size={15} color={colors.text.muted} strokeWidth={1.75} />
                        ) : (
                          <Text style={styles.badgeNumber}>{chapter.number}</Text>
                        )}
                      </View>
                      <View style={styles.titleBox}>
                        <Text style={styles.chapterNumber}>
                          {t('timeline.chapter', { number: chapter.number })}
                        </Text>
                        <Text style={styles.chapterTitle}>{chapter.title}</Text>
                      </View>
                      {readable ? (
                        <Pressable
                          // the row already says it opens the chapter: this is its quest-style face
                          accessible={false}
                          onPress={() => {
                            setReading(chapter.number);
                          }}
                          style={({ pressed }) => [styles.read, pressed && styles.readPressed]}
                        >
                          <Text style={styles.readText}>{pixelText(t('timeline.read'))}</Text>
                          <IconChevronRight
                            size={16}
                            color={colors.brand.primaryLight}
                            strokeWidth={2.5}
                          />
                        </Pressable>
                      ) : null}
                    </View>
                    {percent !== null && chapter.expInLevel !== null && chapter.expForNextLevel ? (
                      <View style={styles.progress}>
                        <View style={styles.bar}>
                          <View style={[styles.fill, { width: `${percent}%` }]} />
                        </View>
                        <Text style={styles.condition}>
                          {t('timeline.progress', {
                            exp: chapter.expInLevel,
                            next: chapter.expForNextLevel,
                          })}
                        </Text>
                      </View>
                    ) : null}
                    {chapter.state === 'locked' ? (
                      <Text style={styles.hint}>{t('timeline.lockedHint')}</Text>
                    ) : null}
                  </Pressable>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space[12], paddingBottom: space[40] },
  heading: { color: colors.text.primary, fontSize: fontSize[16], fontWeight: '600' },
  cards: { gap: space[8], paddingRight: space[16], paddingVertical: space[8] },
  storyCard: {
    width: 150,
    minHeight: 96,
    gap: space[4],
    borderRadius: radius.sm,
    borderWidth: 2,
    padding: space[12],
  },
  // medium weight: in the bold one the "c" reads as an "o" at this size
  storyName: { fontFamily: 'PixelifySans_500Medium', fontSize: fontSize[17] },
  storyMeta: { color: colors.text.secondary, fontSize: fontSize[12] },
  badge: {
    color: colors.status.success,
    fontFamily: 'PixelifySans_500Medium',
    fontSize: fontSize[13],
  },
  summary: { gap: space[8] },
  description: { color: colors.text.secondary, fontSize: fontSize[13] },
  chapter: {
    gap: space[8],
    backgroundColor: colors.bg.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border.subtle,
    padding: space[12],
  },
  current: { borderColor: colors.brand.primary, borderWidth: 2 },
  locked: { opacity: 0.55 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  badgeIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.sunken,
  },
  badgeDone: { backgroundColor: colors.status.successFill },
  badgeNumber: { color: colors.brand.primaryLight, fontSize: fontSize[14], fontWeight: '700' },
  titleBox: { flex: 1 },
  chapterNumber: { color: colors.text.muted, fontSize: fontSize[11], fontWeight: '600' },
  chapterTitle: { color: colors.text.primary, fontSize: fontSize[15], fontWeight: '600' },
  progress: { gap: space[4] },
  bar: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.bg.sunken,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.brand.primary, borderRadius: radius.pill },
  condition: { color: colors.brand.primaryLight, fontSize: fontSize[12] },
  read: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.bg.base,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.brand.primary,
    borderBottomWidth: READ_LEDGE,
    borderBottomColor: mix(colors.brand.primary, '#000000', 0.35),
    paddingVertical: space[4],
    paddingLeft: space[12],
    paddingRight: space[8],
  },
  // sinks onto its ledge; the margin keeps the row height the same
  readPressed: { borderBottomWidth: 2, marginTop: READ_LEDGE - 2 },
  readText: {
    color: colors.brand.primaryLight,
    fontFamily: 'PixelifySans_500Medium',
    fontSize: fontSize[15],
  },
  hint: { color: colors.text.muted, fontSize: fontSize[12] },
});
