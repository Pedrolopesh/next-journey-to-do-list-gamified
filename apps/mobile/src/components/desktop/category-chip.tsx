import { StyleSheet, Text, View } from 'react-native';

import { colors, rgba } from '@/theme';

type Props = {
  name: string;
  /** Color of the category, the same one of its pill. */
  color: string;
};

/** Small tag with the category of an item: the category color on the border and as a soft fill. */
export function CategoryChip({ name, color }: Props) {
  return (
    <View
      accessibilityLabel={name}
      style={[styles.chip, { borderColor: color, backgroundColor: rgba(color, 0.16) }]}
    >
      <Text style={styles.text} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    maxWidth: 140,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  text: { color: colors.text.primary, fontSize: 11, fontWeight: '600' },
});
