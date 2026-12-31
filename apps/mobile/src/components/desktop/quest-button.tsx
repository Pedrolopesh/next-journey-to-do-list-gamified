import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, mix, pixelText } from '@/theme';

/** Thickness of the ledge under the button; it sinks into it when pressed. */
const LEDGE = 4;

type Props = {
  /** Text of the button; without it, `accessibilityLabel` names the icon. */
  label?: string;
  accessibilityLabel?: string;
  onPress: () => void;
  icon?: ReactNode;
  /** The chosen option of a group (page, filter): lilac edge, unlike the others. */
  selected?: boolean;
  /** The main action of the page. */
  primary?: boolean;
  small?: boolean;
  link?: boolean;
  /** Color of a category: the chosen option takes it as its face, like the pills of the app. */
  tint?: string;
};

type Tones = { face: string; edge: string; border: string };

/** Face, ledge and border of the button for each state; a category tint replaces the brand colors. */
function tones({
  selected,
  primary,
  tint,
}: {
  selected: boolean;
  primary: boolean;
  tint: string | undefined;
}): Tones {
  if (tint) {
    return selected
      ? { face: tint, edge: mix(tint, '#000000', 0.45), border: tint }
      : { face: colors.bg.raised, edge: tint, border: colors.border.strong };
  }
  if (selected) {
    return {
      face: colors.bg.selected,
      edge: colors.brand.primaryLight,
      border: colors.brand.primaryLight,
    };
  }
  if (primary) {
    const face = colors.brand.primary;
    return { face, edge: mix(face, '#000000', 0.45), border: face };
  }
  return {
    face: colors.bg.raised,
    edge: colors.brand.primaryDark,
    border: colors.border.strong,
  };
}

/** Compact quest-style button of the desktop layout: same ledge and pixel font as the app's button. */
export function QuestButton({
  label,
  accessibilityLabel,
  onPress,
  icon,
  selected = false,
  primary = false,
  small = false,
  link = false,
  tint,
}: Props) {
  const { face, edge, border } = tones({ selected, primary, tint });
  return (
    <Pressable
      accessibilityRole={link ? 'link' : 'button'}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={(state) => {
        const { pressed, hovered } = state as { pressed: boolean; hovered?: boolean };
        return [
          styles.base,
          small && styles.small,
          !label && styles.iconOnly,
          {
            backgroundColor: hovered && !selected ? mix(face, '#ffffff', 0.12) : face,
            borderColor: border,
            borderBottomColor: edge,
            borderBottomWidth: pressed ? 1 : LEDGE,
            marginTop: pressed ? LEDGE - 1 : 0,
          },
        ];
      }}
    >
      {icon}
      {label ? (
        <Text style={[styles.label, small && styles.smallLabel]} numberOfLines={1}>
          {pixelText(label)}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 2,
  },
  small: { height: 36, paddingHorizontal: 10 },
  iconOnly: { width: 40, paddingHorizontal: 0 },
  label: {
    color: colors.text.primary,
    fontSize: 14,
    fontFamily: 'PixelifySans_500Medium',
    letterSpacing: 0.5,
  },
  smallLabel: { fontSize: 12 },
});
