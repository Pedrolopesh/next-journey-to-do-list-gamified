import type { StorySummary, Timeline } from '@nextjourney/contracts';
import { IconCheck, IconLock } from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChapterReader } from '@/components/chapter-reader';
import { ErrorState, SkeletonList } from '@/components/states';
import { TabScreen } from '@/components/tab-screen';
import { useTablet } from '@/features/desktop/use-desktop';
import { STORY_IMAGES } from '@/features/onboarding/story-art';
import { colors, ledge, pixelText, radius } from '@/theme';

import { DesktopShell } from './desktop-shell';
import { QuestButton } from './quest-button';

const SCENE_HEIGHT = 220;

type Props = {
  stories: StorySummary[] | undefined;
  slug: string | null;
  chapters: Timeline['chapters'] | undefined;
  failed: boolean;
  onRetry: () => void;
  onPickStory: (slug: string) => void;
  /** Chapter being read; null shows the latest one already unlocked. */
  reading: number | null;
  onRead: (chapter: number) => void;
  onPlay: () => void;
  playing: boolean;
};

/** "My story" on desktop: stories, chapters and the reading side by side. */
export function DesktopStory(props: Props) {
  const { t } = useTranslation();
  const { stories, slug, chapters, reading, onRead } = props;
  const [width, setWidth] = useState(0);
  const tablet = useTablet();
  const selected = stories?.find((story) => story.slug === slug);
  const readable = (chapters ?? []).filter(
    (chapter) => chapter.state === 'completed' && chapter.text,
  );
  const open = readable.find((chapter) => chapter.number === reading) ?? readable.at(-1);
  const next = readable.find((chapter) => chapter.number === (open?.number ?? 0) + 1);
  const previous = readable.find((chapter) => chapter.number === (open?.number ?? 0) - 1);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight' && next) onRead(next.number);
      if (event.key === 'ArrowLeft' && previous) onRead(previous.number);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [next, previous, onRead]);

  return (
    <DesktopShell>
      <View style={tablet ? styles.lists : styles.side}>
        <ScrollView
          style={[styles.stories, tablet && styles.fullColumn]}
          contentContainerStyle={styles.column}
        >
          <Text style={styles.title} accessibilityRole="header">
            {pixelText(t('desktop.stories'))}
          </Text>
          {(stories ?? []).map((story) => {
            const picked = story.slug === slug;
            return (
              <Pressable
                key={story.slug}
                accessibilityRole="radio"
                accessibilityState={{ selected: picked }}
                accessibilityLabel={t('timeline.storyTab', { name: story.name })}
                onPress={() => {
                  props.onPickStory(story.slug);
                }}
                style={({ pressed }) => [
                  styles.story,
                  ledge(picked ? colors.brand.primaryLight : colors.brand.primaryDark, pressed),
                  picked && styles.storyPicked,
                ]}
              >
                <Image
                  source={STORY_IMAGES[story.slug]}
                  style={styles.thumb}
                  accessibilityIgnoresInvertColors
                />
                <View style={styles.fill}>
                  <Text style={styles.name} numberOfLines={1}>
                    {story.name}
                  </Text>
                  <Text style={styles.meta}>
                    {t('timeline.chaptersDone', {
                      done: story.chaptersCompleted,
                      total: story.chapterCount,
                    })}
                  </Text>
                </View>
                {story.isActive ? (
                  <Text style={styles.active}>{pixelText(t('timeline.activeBadge'))}</Text>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView style={[styles.chapters, tablet && styles.fullColumn]}>
          <Text style={[styles.title, styles.pad]} accessibilityRole="header">
            {pixelText(t('timeline.chapters'))}
          </Text>
          {props.failed ? (
            <ErrorState
              message={t('items.load')}
              retryLabel={t('items.retry')}
              onRetry={props.onRetry}
            />
          ) : !chapters ? (
            <SkeletonList />
          ) : (
            chapters.map((chapter) => {
              const canRead = readable.some((entry) => entry.number === chapter.number);
              return (
                <Pressable
                  key={chapter.number}
                  disabled={!canRead}
                  accessibilityRole="button"
                  accessibilityState={{ selected: open?.number === chapter.number }}
                  accessibilityLabel={`${t('timeline.chapter', { number: chapter.number })}: ${chapter.title}. ${t(`timeline.state.${chapter.state}`)}`}
                  onPress={() => {
                    onRead(chapter.number);
                  }}
                  style={[styles.chapter, open?.number === chapter.number && styles.chapterOpen]}
                >
                  {chapter.state === 'completed' ? (
                    <IconCheck size={18} color={colors.status.success} strokeWidth={2.5} />
                  ) : chapter.state === 'locked' ? (
                    <IconLock size={16} color={colors.text.muted} />
                  ) : (
                    <View style={styles.dot} />
                  )}
                  <View style={styles.fill}>
                    <Text style={[styles.name, chapter.state === 'locked' && styles.locked]}>
                      {`${chapter.number}. ${chapter.title}`}
                    </Text>
                    <Text style={styles.meta}>
                      {chapter.state === 'current' &&
                      chapter.expInLevel !== null &&
                      chapter.expForNextLevel
                        ? t('timeline.progress', {
                            exp: chapter.expInLevel,
                            next: chapter.expForNextLevel,
                          })
                        : t(`timeline.state.${chapter.state}`)}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </View>

      <View
        style={styles.reader}
        onLayout={(event) => {
          setWidth(event.nativeEvent.layout.width);
        }}
      >
        {width > 0 ? (
          <TabScreen
            title={t('profile.myStory')}
            previewStory={slug}
            bannerAspectRatio={width / SCENE_HEIGHT}
            debug={false}
            onPanel
          >
            <ScrollView key={open?.number ?? 'about'} contentContainerStyle={styles.reading}>
              {selected ? (
                <View style={styles.summary}>
                  <Text style={styles.about}>
                    {t(`story.about.${selected.slug}`, { defaultValue: selected.description })}
                  </Text>
                  {!selected.isActive ? (
                    <QuestButton
                      primary
                      label={props.playing ? '…' : t('timeline.playStory')}
                      onPress={props.onPlay}
                    />
                  ) : null}
                </View>
              ) : null}
              {open?.text ? (
                <>
                  <ChapterReader
                    storyName={selected?.name ?? ''}
                    number={open.number}
                    title={open.title}
                    text={open.text}
                    hook={open.hook}
                    hasNext={next !== undefined}
                    accent={selected?.themeColor ?? colors.brand.primary}
                    onNext={() => {
                      if (next) onRead(next.number);
                    }}
                  />
                  <Text style={styles.meta}>{t('desktop.chapterKeys')}</Text>
                </>
              ) : chapters ? (
                <Text style={styles.meta}>{t('timeline.lockedHint')}</Text>
              ) : null}
            </ScrollView>
          </TabScreen>
        ) : null}
      </View>
    </DesktopShell>
  );
}

const panel = { borderRadius: radius.sm, backgroundColor: colors.bg.surface } as const;

const styles = StyleSheet.create({
  side: { flexDirection: 'row', gap: 12 },
  lists: { width: 280, gap: 12 },
  // spelled out: the columns set flexGrow 0, which would win over the `flex` shorthand
  fullColumn: { width: '100%', flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  stories: { ...panel, width: 300, flexGrow: 0 },
  chapters: { ...panel, width: 320, flexGrow: 0 },
  reader: { ...panel, flex: 1, overflow: 'hidden' },
  column: { padding: 8, gap: 8 },
  pad: { padding: 16 },
  title: { color: colors.text.primary, fontSize: 17, fontFamily: 'PixelifySans_700Bold' },
  story: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: 6,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  storyPicked: { borderColor: colors.brand.primaryLight, backgroundColor: colors.bg.selected },
  thumb: { width: 76, height: 44, borderRadius: 4 },
  fill: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: colors.text.primary, fontSize: 14, fontWeight: '600' },
  meta: { color: colors.text.muted, fontSize: 12 },
  active: { color: colors.status.success, fontSize: 12, fontFamily: 'PixelifySans_500Medium' },
  chapter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  chapterOpen: { backgroundColor: colors.bg.selected },
  dot: {
    width: 14,
    height: 14,
    margin: 2,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.brand.primaryLight,
  },
  locked: { color: colors.text.secondary },
  reading: { gap: 16, paddingBottom: 40, maxWidth: 680, width: '100%', alignSelf: 'center' },
  summary: { gap: 12, alignItems: 'flex-start' },
  about: { color: colors.text.secondary, fontSize: 13 },
});
