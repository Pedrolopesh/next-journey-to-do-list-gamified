import { useFocusEffect } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

import { NATIVE_DRIVER } from '@/theme';

const DURATION = 180;

/**
 * Fades its content in each time the screen comes into view, so a page that appears after a click
 * eases in instead of snapping.
 */
export function FadeIn({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [opacity] = useState(() => new Animated.Value(0));
  useFocusEffect(
    useCallback(() => {
      opacity.setValue(0);
      const run = Animated.timing(opacity, {
        toValue: 1,
        duration: DURATION,
        easing: Easing.out(Easing.quad),
        useNativeDriver: NATIVE_DRIVER,
      });
      run.start();
      return () => {
        run.stop();
        opacity.setValue(1);
      };
    }, [opacity]),
  );
  return <Animated.View style={[{ flex: 1, opacity }, style]}>{children}</Animated.View>;
}
