import type { Achievement } from '@nextjourney/contracts';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { tierColor } from '@/features/achievements/tier';
import { useDesktop, useTablet } from '@/features/desktop/use-desktop';
import { colors, fontSize, radius, softGlowOutline, space } from '@/theme';

import { Insignia } from './pixel-art';

type Props = { achievement: Achievement; onPress: (achievement: Achievement) => void };

/** Gallery piece: badge on top and a frame in the class color; dimmed while locked. */
export function AchievementCard({ achievement, onPress }: Props) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const tablet = useTablet();
  const { unlocked, progress } = achievement;
  const frame = tierColor(achievement.tier);
  const description = achievement.description ?? t('achievements.secretHint');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${achievement.name}. ${description}. ${unlocked ? t('achievements.unlocked') : t('achievements.locked')}`}
      onPress={() => {
        onPress(achievement);
      }}
      style={({ pressed }) => [
        styles.card,
        desktop && styles.cell,
        tablet && styles.tabletCell,
        unlocked ? softGlowOutline(frame) : styles.locked,
        pressed && styles.pressed,
      ]}
    >
      <View style={!unlocked && styles.dimmed}>
        <Insignia glyph={achievement.glyph} size={64} />
      </View>
      <Text style={styles.name} numberOfLines={2}>
        {achievement.name}
      </Text>
      <Text style={unlocked ? styles.done : styles.status}>
        {unlocked
          ? t('achievements.unlocked')
          : progress
            ? `${progress.current}/${progress.target}`
            : t('achievements.locked')}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48.5%',
    alignItems: 'center',
    gap: space[4],
    backgroundColor: colors.bg.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    padding: space[12],
  },
  // a fixed width on the wide window, as many per row as fit
  cell: { width: 184 },
  tabletCell: { width: '23.5%' },
  locked: { borderColor: colors.border.subtle },
  dimmed: { opacity: 0.45 },
  pressed: { transform: [{ scale: 0.98 }] },
  name: {
    color: colors.text.primary,
    fontSize: fontSize[14],
    fontWeight: '600',
    textAlign: 'center',
  },
  done: { color: colors.text.primary, fontSize: fontSize[12], fontWeight: '600' },
  status: { color: colors.text.secondary, fontSize: fontSize[12] },
});
