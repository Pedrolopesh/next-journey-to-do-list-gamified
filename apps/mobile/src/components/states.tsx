import type { Icon } from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { Animated, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Button } from '@/components/button';
import { colors, fontSize, NATIVE_DRIVER, radius, space } from '@/theme';

/** One opacity value that pulses, shared by the pieces of a skeleton so they breathe together. */
function usePulse(): Animated.Value {
  const [opacity] = useState(() => new Animated.Value(0.5));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [opacity]);
  return opacity;
}

/** A gray block pulsing where something is about to appear. */
export function SkeletonBlock({ style }: { style?: StyleProp<ViewStyle> }) {
  const opacity = usePulse();
  return <Animated.View aria-hidden style={[styles.skeletonBlock, style, { opacity }]} />;
}

/** Gray lines pulsing while the list loads (skeleton). */
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  const opacity = usePulse();
  return (
    <View style={styles.skeletonList} aria-hidden>
      {Array.from({ length: rows }, (_, index) => (
        <Animated.View key={index} style={[styles.skeletonRow, { opacity }]} />
      ))}
    </View>
  );
}

/** Gray tiles in a grid, for the galleries (achievements). */
export function SkeletonGrid({ cells = 12 }: { cells?: number }) {
  const opacity = usePulse();
  return (
    <View style={styles.skeletonGrid} aria-hidden>
      {Array.from({ length: cells }, (_, index) => (
        <Animated.View key={index} style={[styles.skeletonCell, { opacity }]} />
      ))}
    </View>
  );
}

/**
 * Page without items: an icon in a circle, a title and a friendly message saying what to do, as if
 * the information did not exist yet (and not as an error).
 */
export function EmptyState({
  title,
  hint,
  icon: IconComponent,
}: {
  title: string;
  hint?: string;
  icon?: Icon;
}) {
  return (
    <View style={styles.empty} accessibilityRole="summary">
      {IconComponent ? (
        <View style={styles.emptyIcon} aria-hidden>
          <IconComponent size={36} color={colors.brand.primaryLight} strokeWidth={1.75} />
        </View>
      ) : null}
      <Text style={styles.emptyTitle} accessibilityRole="header">
        {title}
      </Text>
      {hint ? <Text style={styles.emptyHint}>{hint}</Text> : null}
    </View>
  );
}

export function ErrorState({
  message,
  retryLabel,
  retrying = false,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  /** Shows the button loading while the retry runs. */
  retrying?: boolean;
  onRetry: () => void;
}) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <Text style={styles.title}>{message}</Text>
      <Button label={retryLabel} variant="secondary" loading={retrying} onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonList: { gap: space[8], paddingVertical: space[12] },
  skeletonBlock: { borderRadius: radius.card, backgroundColor: colors.bg.surface },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[12],
    paddingVertical: space[12],
  },
  skeletonCell: {
    width: 104,
    height: 112,
    borderRadius: radius.card,
    backgroundColor: colors.bg.surface,
  },
  skeletonRow: { height: 68, borderRadius: radius.card, backgroundColor: colors.bg.surface },
  empty: {
    alignItems: 'center',
    gap: space[12],
    paddingVertical: space[40],
    paddingHorizontal: space[24],
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg.surface,
    borderWidth: 1,
    borderColor: colors.border.strong,
  },
  emptyTitle: {
    color: colors.text.primary,
    fontSize: fontSize[18],
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyHint: {
    color: colors.text.secondary,
    fontSize: fontSize[14],
    lineHeight: 20,
    textAlign: 'center',
  },
  center: { alignItems: 'center', gap: space[8], paddingVertical: space[24] },
  title: { color: colors.text.secondary, fontSize: fontSize[14], textAlign: 'center' },
  hint: { color: colors.text.muted, fontSize: fontSize[12], textAlign: 'center' },
});
