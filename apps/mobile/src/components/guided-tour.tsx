import type { ComponentRef } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BackHandler,
  type LayoutChangeEvent,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { PixelArt } from '@/components/pixel-art';
import { TapHint } from '@/components/tap-hint';
import type { TourStep } from '@/features/tour/tour-steps';
import { getTourTarget, revealTourTarget } from '@/features/tour/tour-targets';
import { colors, fontSize, radius, size, space } from '@/theme';

type Rect = { x: number; y: number; width: number; height: number };
type Box = { left: number; top: number; width: number; height: number };

type Props = {
  steps: TourStep[];
  /** Called when a step opens (the app goes to its tab). Must be stable. */
  onOpen: (step: TourStep) => void;
  onFinish: () => void;
  /** Optional last-step shortcut to create the first item. */
  onCreateFirst?: () => void;
};

const TAB_COUNT = 5;
/** On a wide screen the card keeps a reading width, next to what it explains. */
const CARD_MAX = 420;
/** Breathing room between the lit element and the dimmed area. */
const PAD = space[8];
/** The tab switch and the scroll take a moment: the target is measured a few times until it settles. */
const MEASURE_EVERY_MS = 120;
const MEASURE_TIMES = 8;
/**
 * Guided tour of the app: the screen goes dark and a cut-out lights one real element at a time,
 * with an animation showing that it can be touched. Only the card's buttons answer during the tour.
 * It sits above the tabs, so it follows the person from one screen to another. Nothing is saved or
 * created by the tour itself. Skippable at any step.
 */
export function GuidedTour({ steps, onOpen, onFinish, onCreateFirst }: Props) {
  const { t } = useTranslation();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState({ width: window.width, height: window.height });
  const [index, setIndex] = useState(0);
  // A measured rectangle belongs to the step it was measured for
  const [measured, setMeasured] = useState<{ key: string; rect: Rect } | null>(null);
  const root = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0 });
  const step = steps[index];

  useEffect(() => {
    if (!step) return undefined;
    onOpen(step);
    const { target, key } = step;
    if (!target) return undefined;
    let times = 0;
    let timer: ReturnType<typeof setTimeout>;
    const measure = (): void => {
      if (times < 2) revealTourTarget(target);
      getTourTarget(target)?.measureInWindow((x, y, width, height) => {
        if (width <= 0 || height <= 0) return;
        const rect = { x: x - origin.current.x, y: y - origin.current.y, width, height };
        setMeasured((last) =>
          last?.key === key &&
          last.rect.x === rect.x &&
          last.rect.y === rect.y &&
          last.rect.width === rect.width &&
          last.rect.height === rect.height
            ? last
            : { key, rect },
        );
      });
      times += 1;
      if (times < MEASURE_TIMES) timer = setTimeout(measure, MEASURE_EVERY_MS);
    };
    timer = setTimeout(measure, MEASURE_EVERY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [step, onOpen]);

  // The Android back button leaves the tour instead of moving the screen under it
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onFinish();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [onFinish]);

  if (!step) return null;
  const last = index === steps.length - 1;
  const tabWidth = area.width / TAB_COUNT;
  const tabBox = (first: number, count: number): Box => ({
    left: tabWidth * first,
    top: area.height - size.navBarHeight,
    width: tabWidth * count,
    height: size.navBarHeight - insets.bottom + PAD,
  });
  const lit = measured?.key === step.key ? measured.rect : null;
  const hole: Box | null = step.tabs
    ? tabBox(step.tabs[0] ?? 0, step.tabs.length)
    : lit
      ? {
          left: Math.max(0, lit.x - PAD),
          top: Math.max(0, lit.y - PAD),
          width: lit.width + PAD * 2,
          height: lit.height + PAD * 2,
        }
      : null;
  // Each lit tab gets its own hint; any other element gets one
  const spots: Box[] = step.tabs
    ? step.tabs.map((tab) => {
        const box = tabBox(tab, 1);
        return { ...box, left: box.left + space[4], width: box.width - space[4] * 2 };
      })
    : hole
      ? [hole]
      : [];
  // The card goes on the side of the screen that has more room, and never past the safe area
  const below = hole ? hole.top + hole.height / 2 < area.height / 2 : false;
  const cardPlacement = hole
    ? below
      ? { top: hole.top + hole.height + space[24] }
      : { bottom: area.height - hole.top + space[24] }
    : null;
  const room = hole
    ? below
      ? area.height - (hole.top + hole.height + space[24]) - insets.bottom - space[8]
      : hole.top - space[24] - insets.top - space[8]
    : null;

  const wide = area.width > CARD_MAX * 2;
  const cardSide =
    hole && wide
      ? {
          width: CARD_MAX,
          left: Math.min(Math.max(space[16], hole.left), area.width - CARD_MAX - space[16]),
          right: undefined,
        }
      : null;

  const next = (): void => {
    if (last) onFinish();
    else setIndex(index + 1);
  };

  const back = (): void => {
    setIndex(Math.max(0, index - 1));
  };

  const onLayout = (event: LayoutChangeEvent): void => {
    const { width, height } = event.nativeEvent.layout;
    setArea({ width, height });
    root.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
  };

  return (
    <View
      ref={root}
      onLayout={onLayout}
      style={[StyleSheet.absoluteFill, hole ? null : styles.centered]}
      // Swallows every touch outside the card, the lit element included
      onStartShouldSetResponder={() => true}
      accessibilityViewIsModal
    >
      {hole ? (
        <>
          <View style={[styles.dim, { top: 0, left: 0, right: 0, height: hole.top }]} />
          <View
            style={[styles.dim, { top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }]}
          />
          <View
            style={[styles.dim, { top: hole.top, left: 0, width: hole.left, height: hole.height }]}
          />
          <View
            style={[
              styles.dim,
              { top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height },
            ]}
          />
          <View testID="tour-spotlight" pointerEvents="none" style={[styles.ring, hole]} />
        </>
      ) : (
        <View style={[styles.dim, StyleSheet.absoluteFill]} />
      )}

      <View
        style={[
          styles.card,
          cardPlacement ? styles.cardPlaced : null,
          cardPlacement,
          cardSide,
          !hole && wide ? styles.cardCentered : null,
          room !== null && room > 0 ? { maxHeight: room } : null,
        ]}
      >
        <View style={styles.header}>
          <PixelArt name={step.art} size={24} />
          <Text style={styles.title} accessibilityRole="header">
            {t(`tour.${step.key}.title`)}
          </Text>
          <Text style={styles.counter}>
            {t('tour.counter', { current: index + 1, total: steps.length })}
          </Text>
        </View>
        {/* The text scrolls only if the screen is too small for it: the buttons stay in view */}
        <ScrollView style={styles.textArea} showsVerticalScrollIndicator={false}>
          <Text style={styles.text}>{t(`tour.${step.key}.text`)}</Text>
        </ScrollView>
        <View style={styles.dots} aria-hidden>
          {steps.map((entry, position) => (
            <View key={entry.key} style={[styles.dot, position === index && styles.dotOn]} />
          ))}
        </View>
        <View style={styles.actions}>
          {index > 0 ? (
            <View style={styles.back}>
              <Button label={t('tour.back')} variant="ghost" onPress={back} />
            </View>
          ) : null}
          <View style={styles.main}>
            <Button label={last ? t('tour.start') : t('tour.next')} onPress={next} />
          </View>
        </View>
        {last && onCreateFirst ? (
          <Button label={t('tour.createFirst')} variant="secondary" onPress={onCreateFirst} />
        ) : null}
        {last ? null : <Button label={t('tour.skip')} variant="ghost" onPress={onFinish} />}
      </View>

      {spots.map((spot) => (
        <TapHint key={spot.left} spot={spot} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { justifyContent: 'center', paddingHorizontal: space.screenMargin },
  dim: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.72)' },
  ring: {
    position: 'absolute',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.brand.primaryLight,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  back: { flex: 1 },
  main: { flex: 2 },
  textArea: { flexGrow: 0, flexShrink: 1 },
  card: {
    gap: space[12],
    backgroundColor: colors.bg.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border.strong,
    padding: space[16],
  },
  cardPlaced: { position: 'absolute', left: space.screenMargin, right: space.screenMargin },
  cardCentered: { width: CARD_MAX, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  counter: { color: colors.text.muted, fontSize: fontSize[12], fontWeight: '600' },
  title: { flex: 1, color: colors.text.primary, fontSize: fontSize[18], fontWeight: '700' },
  text: { color: colors.text.secondary, fontSize: fontSize[14], lineHeight: 21 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: space[4] },
  dot: { width: 8, height: 8, borderRadius: radius.pill, backgroundColor: colors.border.strong },
  dotOn: { backgroundColor: colors.brand.primaryLight },
});
