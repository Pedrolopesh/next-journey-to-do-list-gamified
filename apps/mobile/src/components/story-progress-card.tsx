import { DEFAULT_GAME_CONFIG } from '@nextjourney/contracts';
import { IconChevronDown, IconChevronUp, IconCoin } from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { storyRatio, useMe } from '@/api/queries';
import { useProgressCardPrefs } from '@/features/progress/card-prefs';
import { colors, fontSize, radius, rgba, size, space, tonedCard } from '@/theme';

import { LevelInfoModal } from './info-modals';
import { PixelArt } from './pixel-art';

type Props = {
  /** Shows the coin balance in the footer (the tabs show it; the Home already has the coins indicator). */
  showCoins?: boolean;
  /** Lets the person minimize the card to one row (the lists); the Home always shows it whole. */
  collapsible?: boolean;
};

type ViewProps = {
  name: string;
  /** Current chapter ("Capítulo 1: A chegada") or "História concluída". */
  subtitle: string;
  chapter: number;
  completed: boolean;
  level: number;
  coins: number;
  expInLevel: number;
  expForNextLevel: number;
  /** How full the current chapter already is, from 0 to 1. */
  ratio: number;
  showCoins?: boolean;
  /** One compact row instead of the whole card. */
  compact?: boolean;
  /** The card can be minimized: leaves room for the minimize button, or draws the expand arrow. */
  toggleable?: boolean;
};

/** One segment of the bar: the fill animates when the value changes (EXP going up). */
function Segment({ fill }: { fill: number }) {
  const [value] = useState(() => new Animated.Value(fill));
  useEffect(() => {
    Animated.timing(value, { toValue: fill, duration: 450, useNativeDriver: false }).start();
  }, [fill, value]);
  return (
    <View style={styles.segment}>
      <Animated.View
        style={[
          styles.fill,
          { width: value.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
        ]}
      />
    </View>
  );
}

/**
 * Story progress, visual part only (no server data): the Home, the tabs and the intro demo
 * use this same component, so the look changes in all of them at once.
 */
export function StoryProgressView({
  name,
  subtitle,
  chapter,
  completed,
  level,
  coins,
  expInLevel,
  expForNextLevel,
  ratio,
  showCoins = false,
  compact = false,
  toggleable = false,
}: ViewProps) {
  const { t } = useTranslation();
  const total = DEFAULT_GAME_CONFIG.chaptersPerStory;
  const label = `${t('progress.label')}: ${name}. ${subtitle}. ${t('progress.level', { level })}. ${t('progress.coins', { count: coins })}`;
  const segments = (
    <View style={[styles.segments, compact && styles.segmentsCompact]}>
      {Array.from({ length: total }, (_, index) => (
        <Segment
          key={index}
          fill={completed || index + 1 < chapter ? 1 : index + 1 === chapter ? ratio : 0}
        />
      ))}
    </View>
  );
  const coinChip = (
    <View style={styles.coins}>
      <IconCoin size={14} color={colors.brand.gold} strokeWidth={1.75} />
      <Text style={styles.coinsText}>{coins}</Text>
    </View>
  );

  if (compact) {
    return (
      <View
        style={styles.compact}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      >
        <PixelArt name="scenery" size={28} />
        <View style={styles.level}>
          <Text style={styles.levelText}>{t('progress.level', { level })}</Text>
        </View>
        <View style={styles.compactBar}>{segments}</View>
        {showCoins ? coinChip : null}
        {toggleable ? (
          <IconChevronDown size={20} color={colors.text.muted} strokeWidth={2.5} />
        ) : null}
      </View>
    );
  }

  return (
    <View
      style={styles.card}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
    >
      <View style={[styles.top, toggleable && styles.topToggle]}>
        <PixelArt name="scenery" size={48} />
        <View style={styles.titles}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.chapter} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>
      </View>
      <View style={styles.stats}>
        <View style={styles.level}>
          <Text style={styles.levelText}>{t('progress.level', { level })}</Text>
        </View>
        {showCoins ? coinChip : null}
        <Text style={[styles.footText, styles.expText]}>
          {t('progress.exp', { exp: expInLevel, next: expForNextLevel })}
        </Text>
      </View>
      {segments}
      <Text style={styles.footText}>
        {t('home.chapterOf', { number: Math.min(chapter, total), total })}
      </Text>
    </View>
  );
}

/** The user's story progress, the same on the Home and in the tabs (server data). */
export function StoryProgressCard({ showCoins = false, collapsible = false }: Props) {
  const { t } = useTranslation();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const collapsed = useProgressCardPrefs((state) => state.collapsed);
  const setCollapsed = useProgressCardPrefs((state) => state.setCollapsed);
  if (!me) return null;
  const { player, story } = me;
  const { completed, chapter } = player.story;
  const minimized = collapsible && collapsed;
  const view = (
    <StoryProgressView
      name={story?.name ?? t('progress.label')}
      subtitle={
        completed
          ? t('progress.storyDone')
          : t('progress.chapter', { number: chapter, title: story?.chapterTitle ?? '' })
      }
      chapter={chapter}
      completed={completed}
      level={player.level}
      coins={player.coins}
      expInLevel={player.expInLevel}
      expForNextLevel={player.expForNextLevel}
      ratio={storyRatio(me)}
      showCoins={showCoins}
      compact={minimized}
      toggleable={collapsible}
    />
  );

  // Minimized: the whole row is the button that brings the card back
  if (minimized) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('progress.expand')}
        onPress={() => {
          setCollapsed(false);
        }}
        style={styles.compactPress}
      >
        {view}
      </Pressable>
    );
  }

  return (
    <>
      <LevelInfoModal
        visible={open}
        level={player.level}
        expInLevel={player.expInLevel}
        expForNextLevel={player.expForNextLevel}
        chapter={chapter}
        storySlug={story?.slug ?? null}
        onClose={() => {
          setOpen(false);
        }}
      />
      <View>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('info.level.title')}
          onPress={() => {
            setOpen(true);
          }}
        >
          {view}
        </Pressable>
        {collapsible ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('progress.collapse')}
            hitSlop={4}
            onPress={() => {
              setCollapsed(true);
            }}
            style={styles.toggle}
          >
            <IconChevronUp size={20} color={colors.text.secondary} strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space[12],
    ...tonedCard(colors.brand.primary),
    borderRadius: radius.card,
    padding: space[16],
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[12] },
  // Room for the minimize button in the corner
  topToggle: { paddingRight: size.touchTarget - space[12] },
  toggle: {
    position: 'absolute',
    top: space[4],
    right: space[4],
    width: size.touchTarget,
    height: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stats: { flexDirection: 'row', alignItems: 'center', gap: space[8] },
  expText: { marginLeft: 'auto' },
  compactPress: { borderRadius: radius.card },
  compact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    minHeight: size.touchTarget,
    ...tonedCard(colors.brand.primary),
    borderRadius: radius.card,
    paddingHorizontal: space[12],
    paddingVertical: space[8],
  },
  compactBar: { flex: 1 },
  segmentsCompact: { gap: 2 },
  titles: { flex: 1, gap: 2 },
  name: { color: colors.text.primary, fontSize: fontSize[16], fontWeight: '600' },
  chapter: { color: colors.text.secondary, fontSize: fontSize[13] },
  level: {
    borderRadius: radius.pill,
    backgroundColor: rgba(colors.brand.primary, 0.3),
    paddingVertical: space[4],
    paddingHorizontal: space[12],
  },
  levelText: { color: colors.brand.primaryLight, fontSize: fontSize[12], fontWeight: '700' },
  segments: { flexDirection: 'row', gap: space[4] },
  segment: {
    flex: 1,
    height: 10,
    borderRadius: 3,
    backgroundColor: colors.bg.sunken,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.brand.primary },
  footText: { color: colors.text.muted, fontSize: fontSize[12] },
  coins: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  coinsText: { color: colors.brand.gold, fontSize: fontSize[13], fontWeight: '700' },
});
