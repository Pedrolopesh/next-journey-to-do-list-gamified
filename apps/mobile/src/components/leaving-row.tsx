import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { space } from '@/theme';

/** The row stays to show the check, slides out and then closes its space. */
export const LEAVE_MS = { hold: 350, slide: 220, collapse: 200 } as const;

const SLIDE_DISTANCE = 96;

type Props = {
  /** Starts the exit. Back to false (a refused check) brings the row back. */
  leaving: boolean;
  onGone: () => void;
  children: ReactNode;
};

/**
 * Row of a list that can leave it: the screen stays where it is, the row slides away and the rows
 * below come up smoothly. The gap under the row is part of it, so nothing jumps when it is removed.
 */
export function LeavingRow({ leaving, onGone, children }: Props) {
  const [slide] = useState(() => new Animated.Value(0));
  const [room] = useState(() => new Animated.Value(1));
  const [height, setHeight] = useState(0);
  const gone = useRef(onGone);
  useEffect(() => {
    gone.current = onGone;
  });

  useEffect(() => {
    if (!leaving) return;
    slide.setValue(0);
    room.setValue(1);
    // height cannot run on the native driver, and one view cannot mix both
    const animation = Animated.sequence([
      Animated.delay(LEAVE_MS.hold),
      Animated.timing(slide, { toValue: 1, duration: LEAVE_MS.slide, useNativeDriver: false }),
      Animated.timing(room, { toValue: 0, duration: LEAVE_MS.collapse, useNativeDriver: false }),
    ]);
    animation.start(({ finished }) => {
      if (finished) gone.current();
    });
    return () => {
      animation.stop();
    };
  }, [leaving, room, slide]);

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      onLayout={(event) => {
        // the size from before the exit: the one it closes from
        if (!leaving) setHeight(event.nativeEvent.layout.height);
      }}
      // explicit values when still: the row that closed may be the same one that shows up again
      style={
        leaving && height > 0
          ? [
              styles.closing,
              { height: room.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) },
            ]
          : styles.open
      }
    >
      <Animated.View
        style={[
          styles.row,
          leaving
            ? {
                opacity: slide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
                transform: [
                  {
                    translateX: slide.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, SLIDE_DISTANCE],
                    }),
                  },
                ],
              }
            : styles.inPlace,
        ]}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  closing: { overflow: 'hidden' },
  open: { height: 'auto', overflow: 'visible' },
  inPlace: { opacity: 1, transform: [{ translateX: 0 }] },
  row: { paddingBottom: space[8] },
});
