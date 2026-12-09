import type { Difficulty } from '@nextjourney/contracts';
import { IconStarFilled } from '@tabler/icons-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, ledge, pixelText, radius, rgba, size, softGlow, space } from '@/theme';

const OPTIONS: { value: Difficulty; stars: number; color: string }[] = [
  { value: 'easy', stars: 1, color: colors.status.success },
  { value: 'medium', stars: 2, color: colors.status.warning },
  { value: 'hard', stars: 3, color: colors.status.danger },
];

type Props = { value: Difficulty; onChange: (value: Difficulty) => void };

/**
 * Difficulty selector from Figma: three equal buttons with stars (1, 2 or 3 lit) and the name.
 * The selected one fills with the difficulty color, with the soft glow of the other buttons.
 */
export function DifficultySelector({ value, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.row}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        const label = t(`difficulty.${option.value}`);
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${t('itemForm.difficulty')}: ${label}`}
            onPress={() => {
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.button,
              ledge(option.color, pressed),
              selected && {
                backgroundColor: option.color,
                borderColor: option.color,
                ...softGlow(option.color, { pressed, strength: 0.6 }),
              },
            ]}
          >
            <View style={styles.stars}>
              {[1, 2, 3].map((star) => (
                <IconStarFilled
                  key={star}
                  size={12}
                  color={
                    selected
                      ? star <= option.stars
                        ? colors.text.onPrimary
                        : rgba(colors.text.onPrimary, 0.35)
                      : star <= option.stars
                        ? colors.text.secondary
                        : colors.border.strong
                  }
                />
              ))}
            </View>
            <Text style={[styles.text, selected && styles.textSelected]}>{pixelText(label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // room around it: the selected one's glow is not clipped by the list
  row: { flexDirection: 'row', gap: space[8], paddingBottom: space[8] },
  button: {
    flex: 1,
    minHeight: size.touchTarget + 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
  },
  stars: { flexDirection: 'row', gap: space[4] },
  text: {
    color: colors.text.secondary,
    fontSize: fontSize[14],
    fontFamily: 'PixelifySans_500Medium',
  },
  textSelected: { color: colors.text.onPrimary, fontFamily: 'PixelifySans_500Medium' },
});
