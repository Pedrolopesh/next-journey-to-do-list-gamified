import { StyleSheet, Text } from 'react-native';

import { colors, fontSize, ledge, radius, size, softGlow, space, textOnCategory } from '@/theme';

/**
 * A category as it looks in the filters of the item lists (the selected state): the game button
 * (ledge, 2 px border, Pixelify Sans) in the category color. Not a button.
 */
export function CategoryChip({ name, color }: { name: string; color: string }) {
  return (
    <Text
      style={[
        styles.chip,
        ledge(color, true),
        {
          backgroundColor: color,
          borderColor: color,
          color: textOnCategory(color),
          ...softGlow(color, { strength: 0.6 }),
        },
      ]}
      numberOfLines={1}
    >
      {name}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    minHeight: size.touchTarget,
    textAlignVertical: 'center',
    lineHeight: size.touchTarget - 4,
    paddingHorizontal: space[16],
    borderRadius: radius.sm,
    color: colors.text.onPrimary,
    fontSize: fontSize[15],
    fontFamily: 'PixelifySans_500Medium',
  },
});
