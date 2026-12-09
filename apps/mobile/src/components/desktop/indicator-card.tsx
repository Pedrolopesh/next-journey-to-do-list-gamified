import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PixelArt, type PixelArtName } from '@/components/pixel-art';
import { colors, ledge, pixelText } from '@/theme';

type Props = {
  art: PixelArtName;
  value: number;
  label: string;
  /** The reward the person collects: gold edge and number. */
  gold?: boolean;
  /** Shown on a badge for a moment after the number goes up. */
  gain?: number;
  /** With it the card opens the explanation of the number. */
  onPress?: () => void;
  /** Narrower tile, for the tablet strip. */
  compact?: boolean;
};

/** Counter of the desktop board, drawn as a game tile: square corners, ledge and pixel font. */
export function IndicatorCard({
  art,
  value,
  label,
  gold = false,
  gain = 0,
  onPress,
  compact,
}: Props) {
  const tone = gold ? colors.brand.gold : colors.brand.primary;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={`${label}: ${value}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        compact && styles.compact,
        ledge(tone, pressed),
        { borderColor: gold ? colors.brand.gold : colors.border.strong },
      ]}
    >
      {gain > 0 ? (
        <Text style={styles.gain} accessibilityLiveRegion="polite">{`+${gain}`}</Text>
      ) : null}
      <View style={styles.top}>
        <PixelArt name={art} size={30} />
        <Text style={[styles.value, gold && styles.gold]}>{value}</Text>
      </View>
      <Text style={styles.label} numberOfLines={2}>
        {pixelText(label)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 120,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(18, 18, 42, 0.92)',
  },
  compact: { width: 96, paddingHorizontal: 8 },
  gain: {
    position: 'absolute',
    top: -10,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    color: colors.bg.base,
    backgroundColor: colors.brand.gold,
    fontSize: 13,
    fontWeight: '800',
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // system font: the pixel one draws 2 like 8 and 5 like S
  value: { color: colors.text.primary, fontSize: 30, fontWeight: '800' },
  gold: { color: colors.brand.gold },
  label: { color: colors.text.secondary, fontSize: 12, fontFamily: 'PixelifySans_500Medium' },
});
