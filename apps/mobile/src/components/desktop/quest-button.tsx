import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, mix, pixelText } from '@/theme';

/** Thickness of the ledge under the button; it sinks into it when pressed. */
const LEDGE = 4;
/** Face of the chosen option; gold is left for the coins. */
const SELECTED_FACE = '#2A2150';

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
};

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
}: Props) {
  const face = selected ? SELECTED_FACE : primary ? colors.brand.primary : colors.bg.raised;
  const edge = selected
    ? colors.brand.primaryLight
    : primary
      ? mix(face, '#000000', 0.45)
      : colors.brand.primaryDark;
  const border = selected ? colors.brand.primaryLight : primary ? face : colors.border.strong;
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
  small: { height: 32, paddingHorizontal: 10 },
  iconOnly: { width: 40, paddingHorizontal: 0 },
  label: {
    color: colors.text.primary,
    fontSize: 14,
    fontFamily: 'PixelifySans_700Bold',
    letterSpacing: 0.5,
  },
  smallLabel: { fontSize: 12 },
});
