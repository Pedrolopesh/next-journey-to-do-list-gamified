import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, ledge, pixelText, radius, softGlowOutline, space } from '@/theme';

import { PixelArt, type PixelArtName } from './pixel-art';

type Props = {
  title: string;
  description: string;
  art: PixelArtName;
  onPress: () => void;
  disabled?: boolean;
};

/** Home action button: outlined, with pixel art beside it, a title and a short description. */
export function ActionButton({ title, description, art, onPress, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        softGlowOutline(colors.brand.primary, { pressed }),
        ledge(colors.brand.primary, pressed),
        disabled && styles.disabled,
      ]}
    >
      <PixelArt name={art} size={48} />
      <View style={styles.text}>
        <Text style={styles.title}>{pixelText(title)}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[12],
    borderRadius: radius.sm,
    paddingVertical: space[12],
    paddingHorizontal: space[16],
  },
  text: { flex: 1, gap: 2 },
  title: {
    color: colors.text.primary,
    fontSize: fontSize[16],
    fontFamily: 'PixelifySans_500Medium',
  },
  description: { color: colors.text.secondary, fontSize: fontSize[13] },
  disabled: { opacity: 0.45 },
});
