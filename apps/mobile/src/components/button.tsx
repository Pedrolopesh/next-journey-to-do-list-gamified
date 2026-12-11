import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, mix, pixelText, radius, size } from '@/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'google' | 'apple';
  loading?: boolean;
  disabled?: boolean;
  /** Solid color behind the outlined button: stops another button's glow from showing through the translucent background. */
  backdrop?: string;
  /** Drawn before the label (the Google sign-in button uses it for the logo). */
  icon?: ReactNode;
  /** Little side room, for a row of short labels (the weekdays). */
  tight?: boolean;
};

/** Red face of the Google sign-in button. */
const GOOGLE_RED = '#DB4437';

/** Black face of the Apple sign-in button, with the light edge and gray ledge of the site's App Store button. */
const APPLE_FACE = '#0B0B0F';
const APPLE_EDGE = '#E4E4E7';
const APPLE_LEDGE = '#52525B';

/** Thickness of the "ledge" under the button; it sinks into it when pressed. */
const LEDGE = 4;

/**
 * Quest-style button of the app: square corners, a darker ledge under it and a pixel font. Pressing
 * sinks it onto the ledge, like a physical key. Ghost is text only, in the same font.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  backdrop = colors.bg.base,
  icon,
  tight = false,
}: Props) {
  const inactive = disabled || loading;
  const filled = variant === 'primary' || variant === 'danger' || variant === 'google';
  // White label and spinner: on the colored faces and on the black Apple face
  const lightLabel = filled || variant === 'apple';
  const face =
    variant === 'danger'
      ? colors.status.dangerFill
      : variant === 'google'
        ? GOOGLE_RED
        : colors.brand.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        tight && styles.tight,
        variant === 'ghost' && styles.ghost,
        filled && {
          backgroundColor: face,
          borderBottomWidth: pressed ? 1 : LEDGE,
          borderBottomColor: mix(face, '#000000', 0.45),
          marginTop: pressed ? LEDGE - 1 : 0,
        },
        variant === 'apple' && {
          backgroundColor: APPLE_FACE,
          borderWidth: 2,
          borderBottomWidth: pressed ? 2 : LEDGE,
          borderColor: APPLE_EDGE,
          borderBottomColor: APPLE_LEDGE,
          marginTop: pressed ? LEDGE - 2 : 0,
        },
        variant === 'secondary' && {
          backgroundColor: backdrop,
          borderWidth: 2,
          borderBottomWidth: pressed ? 2 : LEDGE,
          borderColor: colors.brand.primary,
          borderBottomColor: mix(colors.brand.primary, '#000000', 0.35),
          marginTop: pressed ? LEDGE - 2 : 0,
        },
        inactive && styles.disabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={lightLabel ? colors.text.onPrimary : colors.brand.primaryLight} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text style={[styles.label, !lightLabel && styles.ghostLabel]}>{pixelText(label)}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: size.touchTarget + 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: 16,
  },
  tight: { paddingHorizontal: 2 },
  ghost: { backgroundColor: 'transparent' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  disabled: { opacity: 0.45 },
  label: {
    color: colors.text.onPrimary,
    fontSize: fontSize[16],
    fontFamily: 'PixelifySans_500Medium',
    letterSpacing: 0.5,
  },
  ghostLabel: { color: colors.brand.primaryLight },
});
