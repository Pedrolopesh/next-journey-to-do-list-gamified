import type { BannerToAppMessage } from '@nextjourney/contracts';
import { IconChevronLeft } from '@tabler/icons-react-native';
import { useFocusEffect } from 'expo-router';
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chapterProgress, useMe } from '@/api/queries';
import {
  BannerView,
  type BannerViewHandle,
  type InitMessage,
  QG_ASPECT_RATIO,
} from '@/banner/banner-view';
import { characterLayers } from '@/features/qg/character-layers';
import { journeyView } from '@/features/qg/journey-progress';
import { journeyKey, useJourneyStore } from '@/features/qg/journey-store';
import { DEFAULT_STORY_SCENARIO, isStoryScenario } from '@/features/qg/options';
import { useQgPrefs } from '@/features/qg/qg-store';
import { useChapterTransition } from '@/features/qg/use-chapter-transition';
import { useTimeOfDay } from '@/features/qg/use-time-of-day';
import { colors, fontSize, ledge, radius, size, space } from '@/theme';

const CHECK_STEP = 0.2;
/** Where the character stands when only looking at a scenery. */
const PREVIEW_PROGRESS = 0.5;

type Props = {
  title: string;
  /** Banner scene: `journey` (character walking, in the tabs) or `qg` (Home scenery). */
  scene?: 'journey' | 'qg';
  /** The screen owner can send messages to the banner (e.g. ITEM_CHECKED after a check). */
  bannerRef?: RefObject<BannerViewHandle | null>;
  /** Small text above the banner (e.g. "QG"). */
  bannerLabel?: string;
  /** Discreet text below the banner. */
  bannerCaption?: string;
  /** Places the banner inside another layout (the desktop board's scenery strip). */
  frameBanner?: (banner: ReactNode) => ReactNode;
  /** Wider than the phone banner on the desktop layout. */
  bannerAspectRatio?: number;
  /** Story being looked at: the banner shows its scenery instead of the active story's. */
  previewStory?: string | null;
  /** Sits on a panel (desktop) instead of on the page background. */
  onPanel?: boolean;
  /** Sits under a top bar that already clears the status bar. */
  flush?: boolean;
  /** Shows a back button over the banner (stacked screens). */
  onBack?: () => void;
  /** Simulation buttons (development only) to exercise the banner without the API. */
  debug?: boolean;
  children?: ReactNode;
};

/** Tabs screen: banner on top (real chapter position) and the tab content below. */
export function TabScreen({
  title,
  scene = 'journey',
  bannerRef,
  bannerLabel,
  bannerCaption,
  frameBanner = (node) => node,
  bannerAspectRatio = QG_ASPECT_RATIO,
  previewStory,
  onBack,
  debug = true,
  onPanel = false,
  flush = false,
  children,
}: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const ownRef = useRef<BannerViewHandle>(null);
  const banner = bannerRef ?? ownRef;
  const { data: me } = useMe();
  const { timeMode } = useQgPrefs();
  // The journey uses the active story's scenery (story = scenery)
  const storySlug = me?.story?.slug;
  const shownSlug = previewStory ?? storySlug;
  const storyScenario = isStoryScenario(shownSlug) ? shownSlug : DEFAULT_STORY_SCENARIO;
  // Looking at another story: its scenery only, without this story's position or portal
  const previewing = Boolean(previewStory) && previewStory !== storySlug;
  const qgTime = useTimeOfDay(timeMode);
  const userId = me?.user.id;
  const chapter = me?.player.story.chapter;
  const key = userId && storySlug ? journeyKey(userId, storySlug) : undefined;
  const shownChapter = useJourneyStore((state) => (key ? state.shownChapter[key] : undefined));
  // First use of a story on this device: the scene shown follows its current chapter
  useEffect(() => {
    if (key && chapter !== undefined) useJourneyStore.getState().reconcile(key, chapter);
  }, [key, chapter]);
  const view = me ? journeyView(me.player, shownChapter) : null;
  const progress = previewing ? PREVIEW_PROGRESS : (view?.progress ?? 0);
  // An out-of-focus tab stays mounted (instant switch), but the banner stays paused
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => {
        setFocused(false);
      };
    }, []),
  );
  const [ready, setReady] = useState(false);
  const finishTransition = useChapterTransition({
    bannerRef: banner,
    active:
      scene === 'journey' && !previewing && ready && focused && (view?.portalPending ?? false),
    journeyKey: key,
    chapter,
  });
  const [simProgress, setSimProgress] = useState(0);
  const [lastEvent, setLastEvent] = useState('-');

  // INIT: the scenery (QG or main story), the chosen time and the saved character
  const initMessage = useMemo<InitMessage>(
    () => ({
      v: 1,
      type: 'INIT',
      payload:
        scene === 'qg'
          ? {
              scene: 'qg',
              character: characterLayers(me?.character ?? null),
              // The HQ scenery is the one of the active story (the manual choice is gone)
              sceneKey: storyScenario,
              progress: chapterProgress(me),
              timeOfDay: qgTime,
            }
          : {
              scene: 'journey',
              character: characterLayers(me?.character ?? null),
              sceneKey: storyScenario,
              progress,
              timeOfDay: qgTime,
            },
    }),
    [me, scene, storyScenario, qgTime, progress],
  );

  const handleBannerMessage = useCallback(
    (message: BannerToAppMessage) => {
      setLastEvent(message.type);
      if (message.type === 'READY') setReady(true);
      if (message.type === 'CHAPTER_TRANSITION_DONE') finishTransition();
    },
    [finishTransition],
  );

  const simulateCheck = (): void => {
    const next = Math.min(1, simProgress + CHECK_STEP);
    setSimProgress(next);
    banner.current?.send({ v: 1, type: 'ITEM_CHECKED', payload: { progress: next } });
  };

  const simulateChapter = (): void => {
    setSimProgress(0);
    banner.current?.send({
      v: 1,
      type: 'CHAPTER_COMPLETED',
      payload: { nextSceneKey: 'story-1-next' },
    });
  };

  return (
    <View
      style={[styles.container, onPanel && styles.panel, { paddingTop: flush ? 0 : insets.top }]}
    >
      {bannerLabel ? (
        <Text style={styles.bannerLabel} accessibilityRole="header">
          {bannerLabel}
        </Text>
      ) : null}
      {frameBanner(
        <View>
          <BannerView
            ref={banner}
            initMessage={initMessage}
            onMessage={handleBannerMessage}
            aspectRatio={bannerAspectRatio}
            focused={focused}
          />
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              onPress={onBack}
              style={({ pressed }) => [styles.back, ledge(colors.brand.primary, pressed)]}
            >
              <IconChevronLeft size={22} color={colors.text.primary} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>,
      )}
      {bannerCaption ? <Text style={styles.bannerCaption}>{bannerCaption}</Text> : null}
      <View style={styles.body}>
        {children ?? (
          <>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Text style={styles.subtitle}>{t('placeholder.comingSoon')}</Text>
          </>
        )}

        {__DEV__ && debug && (
          <View style={styles.debug}>
            <Text style={styles.debugText}>{t('debug.lastEvent', { event: lastEvent })}</Text>
            <Pressable style={styles.button} accessibilityRole="button" onPress={simulateCheck}>
              <Text style={styles.buttonText}>{t('debug.simulateCheck')}</Text>
            </Pressable>
            <Pressable
              style={[styles.button, styles.buttonSecondary]}
              accessibilityRole="button"
              onPress={simulateChapter}
            >
              <Text style={styles.buttonText}>{t('debug.simulateChapter')}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  panel: { backgroundColor: colors.bg.surface },
  body: { flex: 1, padding: space.screenMargin, gap: space[8] },
  bannerLabel: {
    color: colors.text.secondary,
    fontSize: fontSize[12],
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center',
    paddingVertical: space[4],
  },
  bannerCaption: {
    color: colors.text.muted,
    fontSize: fontSize[12],
    textAlign: 'center',
    paddingHorizontal: space.screenMargin,
    paddingTop: space[8],
  },
  back: {
    position: 'absolute',
    top: space[8],
    left: space[8],
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 15, 25, 0.55)',
  },
  title: {
    color: colors.text.primary,
    fontSize: fontSize[22],
    fontWeight: '600',
    textAlign: 'center',
    marginTop: space[24],
  },
  subtitle: { color: colors.text.secondary, fontSize: fontSize[14], textAlign: 'center' },
  debug: { width: '100%', gap: space[8], marginTop: space[24] },
  debugText: { color: colors.text.muted, fontSize: fontSize[12], textAlign: 'center' },
  button: {
    minHeight: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    backgroundColor: colors.brand.primary,
  },
  buttonSecondary: { backgroundColor: colors.bg.raised },
  buttonText: { color: colors.text.onPrimary, fontSize: fontSize[14], fontWeight: '600' },
});
