import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { useConfettiStore } from '@/features/feedback/confetti-store';
import { colors, NATIVE_DRIVER } from '@/theme';

/** Square sizes of the pieces, in px: pixel art, so no rotation and no round shapes. */
const SIZES = [3, 4, 6] as const;
const COLORS = [
  colors.brand.gold,
  colors.brand.primaryLight,
  colors.status.success,
  colors.status.info,
  colors.status.danger,
] as const;
const PIECES = 16;
const DURATION_MS = 760;

type Piece = { dx: number; rise: number; fall: number; size: number; color: string };

/** One random burst: pieces fly up and to the sides, then drop a little while they fade. */
export function makeBurst(random: () => number = Math.random): Piece[] {
  return Array.from({ length: PIECES }, (_, i) => {
    const angle = (i / PIECES) * Math.PI - Math.PI + (random() - 0.5) * 0.5;
    const speed = 22 + random() * 22;
    return {
      dx: Math.round(Math.cos(angle) * speed * 1.3),
      // Always upward first, even at the edges of the fan
      rise: -Math.round(Math.abs(Math.sin(angle)) * speed) - 4,
      fall: Math.round(10 + random() * 18),
      size: SIZES[Math.floor(random() * SIZES.length)] ?? 4,
      color: COLORS[Math.floor(random() * COLORS.length)] ?? colors.brand.gold,
    };
  });
}

/** Whether the person asked the system for less motion; follows changes while mounted. */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      subscription.remove();
    };
  }, []);
  return reduce;
}

/** One burst from the center of its parent; calls onDone when the pieces are gone. */
function Burst({ onDone }: { onDone: () => void }) {
  const [progress] = useState(() => new Animated.Value(0));
  const [pieces] = useState(() => makeBurst());
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: DURATION_MS,
      easing: Easing.linear,
      useNativeDriver: NATIVE_DRIVER,
    });
    animation.start(({ finished }) => {
      if (finished) done.current();
    });
    return () => {
      animation.stop();
    };
  }, [progress]);

  return (
    <>
      {pieces.map((piece, i) => {
        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, piece.dx],
          easing: Easing.out(Easing.quad),
        });
        // Up fast, then a short drop: a parabola sampled at a few points
        const translateY = progress.interpolate({
          inputRange: [0, 0.45, 1],
          outputRange: [0, piece.rise, piece.rise + piece.fall],
        });
        const opacity = progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] });
        return (
          <Animated.View
            key={i}
            style={[
              styles.piece,
              {
                width: piece.size,
                height: piece.size,
                marginLeft: -piece.size / 2,
                marginTop: -piece.size / 2,
                backgroundColor: piece.color,
                opacity,
                transform: [{ translateX }, { translateY }],
              },
            ]}
          />
        );
      })}
    </>
  );
}

/**
 * Pixel confetti inside its parent, for screens without a ConfettiHost (Storybook). Each new value
 * of `burst` fires one burst; 0 shows nothing.
 */
export function PixelConfetti({ burst }: { burst: number }) {
  const [finished, setFinished] = useState(0);
  if (burst === 0 || burst === finished) return null;
  return (
    <View pointerEvents="none" style={styles.layer} testID="pixel-confetti">
      <Burst
        key={burst}
        onDone={() => {
          setFinished(burst);
        }}
      />
    </View>
  );
}

/** Draws the bursts of the confetti store above every screen; mounted once at the root. */
export function ConfettiHost() {
  const bursts = useConfettiStore((state) => state.bursts);
  const done = useConfettiStore((state) => state.done);
  const attach = useConfettiStore((state) => state.attach);
  useEffect(() => attach(), [attach]);

  if (bursts.length === 0) return null;
  return (
    <View pointerEvents="none" style={styles.layer} testID="confetti-host">
      {bursts.map((burst) => (
        <View key={burst.id} style={[styles.point, { left: burst.x, top: burst.y }]}>
          <Burst
            onDone={() => {
              done(burst.id);
            }}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1000,
    overflow: 'visible',
  },
  point: { position: 'absolute', width: 0, height: 0, overflow: 'visible' },
  piece: { position: 'absolute', left: '50%', top: '50%' },
});
