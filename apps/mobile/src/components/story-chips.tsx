import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, mix, pixelText, radius, rgba, size, space } from '@/theme';

type Chip = { slug: string; name: string; color: string };

type Props = {
  stories: readonly Chip[];
  selected: string | null;
  onSelect: (slug: string) => void;
};

/** Thickness of the "ledge" under a button; the selected one stays sunk onto it. */
const LEDGE = 5;
const SUNK = 2;

/**
 * The scenery buttons ("Praia", "Cidade", ...): quest buttons outlined in the color of the story,
 * in the pixel font. The chosen one is filled, glows and stays pressed. Used in "Mudar história" and
 * in the intro, so they look the same.
 */
export function StoryChips({ stories, selected, onSelect }: Props) {
  return (
    <View style={styles.row}>
      {stories.map((story) => {
        const isSelected = story.slug === selected;
        return (
          <Pressable
            key={story.slug}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={story.name}
            onPress={() => {
              onSelect(story.slug);
            }}
            style={({ pressed }) => {
              const sunk = isSelected || pressed;
              return [
                styles.chip,
                {
                  backgroundColor: isSelected
                    ? mix(story.color, colors.bg.sunken, 0.45)
                    : colors.bg.base,
                  borderColor: isSelected ? story.color : mix(story.color, colors.bg.base, 0.3),
                  borderBottomColor: mix(story.color, '#000000', 0.55),
                  borderBottomWidth: sunk ? SUNK : LEDGE,
                  // the total height stays the same while the button sinks
                  marginTop: sunk ? LEDGE - SUNK : 0,
                },
                isSelected && {
                  boxShadow: [
                    { offsetX: 0, offsetY: 0, blurRadius: 14, color: rgba(story.color, 0.55) },
                  ],
                },
              ];
            }}
          >
            <Text style={styles.label}>{pixelText(story.name)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[8],
    paddingVertical: space[8],
  },
  chip: {
    minHeight: size.touchTarget,
    justifyContent: 'center',
    paddingHorizontal: space[16],
    borderRadius: radius.sm,
    borderWidth: 2,
  },
  // medium weight: in the bold one the "c" reads as an "o" at this size
  label: {
    color: colors.text.primary,
    fontFamily: 'PixelifySans_500Medium',
    fontSize: fontSize[15],
  },
});
