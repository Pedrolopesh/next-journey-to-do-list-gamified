import { IconHandClick } from '@tabler/icons-react-native';
import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { colors, NATIVE_DRIVER, radius } from '@/theme';

/** Where the hint goes, in the coordinates of the view it is drawn in. */
export type HintBox = { left: number; top: number; width: number; height: number };

const HAND_SIZE = 40;

/**
 * Pulsing ring and a tapping hand showing that an element can be touched. `round` draws the ring as
 * a circle (a check). It never takes the touch itself: the element under it stays tappable.
 */
export function TapHint({ spot, round = false }: { spot: HintBox; round?: boolean }) {
  const [pulse] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(pulse, { toValue: 0, duration: 450, useNativeDriver: NATIVE_DRIVER }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [pulse]);

  return (
    <>
      <Animated.View
        testID="tour-tap-hint"
        pointerEvents="none"
        style={[
          styles.pulse,
          spot,
          round && { borderRadius: spot.height / 2 },
          {
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0.15] }),
            transform: [
              { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
            ],
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.hand,
          {
            left: spot.left + spot.width / 2 - HAND_SIZE / 4,
            top: spot.top + spot.height / 2 - HAND_SIZE / 4,
            transform: [
              { translateX: pulse.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
              { translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
              { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] }) },
            ],
          },
        ]}
      >
        <IconHandClick size={HAND_SIZE} color={colors.text.primary} strokeWidth={2} />
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  pulse: {
    position: 'absolute',
    borderRadius: radius.md,
    borderWidth: 4,
    borderColor: colors.brand.gold,
  },
  hand: { position: 'absolute' },
});
