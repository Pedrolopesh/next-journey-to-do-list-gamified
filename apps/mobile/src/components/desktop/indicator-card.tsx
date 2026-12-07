import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PixelArt, type PixelArtName } from '@/components/pixel-art';
import { colors, ledge, pixelText } from '@/theme';

type Props = {
  art: PixelArtName;
  value: number;
  label: string;
  /** The reward the person collects: gold edge and number. */
  gold?: boolean;
  /** With it the card opens the explanation of the number. */
  onPress?: () => void;
};

/** Counter of the desktop board, drawn as a game tile: square corners, ledge and pixel font. */
export function IndicatorCard({ art, value, label, gold = false, onPress }: Props) {
  const tone = gold ? colors.brand.gold : colors.brand.primary;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'summary'}
      accessibilityLabel={`${label}: ${value}`}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        ledge(tone, pressed),
        { borderColor: gold ? colors.brand.gold : colors.border.strong },
      ]}
    >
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
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 6,
    borderRadius: 6,
    backgroundColor: colors.bg.surface,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  // system font: the pixel one draws 2 like 8 and 5 like S
  value: { color: colors.text.primary, fontSize: 30, fontWeight: '800' },
  gold: { color: colors.brand.gold },
  label: { color: colors.text.secondary, fontSize: 12, fontFamily: 'PixelifySans_500Medium' },
});
