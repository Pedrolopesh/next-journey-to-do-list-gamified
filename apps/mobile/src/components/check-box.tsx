import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useConfettiStore } from '@/features/feedback/confetti-store';
import { colors, mix, rgba, size, softGlow } from '@/theme';

import { PixelConfetti, useReduceMotion } from './pixel-confetti';

type Props = {
  checked: boolean;
  disabled?: boolean;
  /** Shows a spinner while the action that the tap started is running. */
  loading?: boolean;
  label: string;
  onPress: () => void;
};

/** Size of one block of the pixel check mark. */
const UNIT = 3;
/** Time between two blocks while the hover draws the mark. */
const DRAW_STEP_MS = 45;

/** The check mark drawn with blocks, like the pixel art icons of the app. */
const PIXEL_CHECK: [number, number][] = [
  [0, 3],
  [1, 4],
  [2, 5],
  [3, 4],
  [4, 3],
  [5, 2],
  [6, 1],
  [7, 0],
];

/**
 * Pixel check of the item rows (lists, board and history): a blocky square, green with a block
 * check mark when done. With a pointer (web), hovering lifts it and draws a faint mark block by
 * block; checking it with a press throws pixel confetti from this box only. "Reduce motion" turns
 * both effects off.
 */
export function CheckBox({ checked, disabled = false, loading = false, label, onPress }: Props) {
  const reduceMotion = useReduceMotion();
  const [hovered, setHovered] = useState(false);
  const [drawn, setDrawn] = useState(0);
  const [burst, setBurst] = useState(0);
  const box = useRef<ComponentRef<typeof View>>(null);
  const hosted = useConfettiStore((state) => state.hosts > 0);
  const burstAt = useConfettiStore((state) => state.burstAt);
  const blocked = disabled || loading;
  const drawing = hovered && !checked && !blocked && !reduceMotion;

  // Hover on an empty box: the mark appears block by block, as a preview of the click
  useEffect(() => {
    if (!drawing) return;
    const timer = setInterval(() => {
      setDrawn((count) => Math.min(count + 1, PIXEL_CHECK.length));
    }, DRAW_STEP_MS);
    return () => {
      clearInterval(timer);
    };
  }, [drawing]);

  // Confetti when a press checks this box. The row may leave its list right away (board), so with
  // a host the burst is drawn above the screen at the box position, not inside the row
  const celebrate = () => {
    if (checked || reduceMotion) return;
    if (!hosted) {
      setBurst((count) => count + 1);
      return;
    }
    box.current?.measureInWindow((x, y, width, height) => {
      burstAt(x + width / 2, y + height / 2);
    });
  };

  const lifted = hovered && !blocked && !reduceMotion;
  return (
    <View ref={box} style={styles.wrap}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled: blocked, busy: loading }}
        accessibilityLabel={label}
        disabled={blocked}
        onPress={() => {
          celebrate();
          onPress();
        }}
        onHoverIn={() => {
          setDrawn(0);
          setHovered(true);
        }}
        onHoverOut={() => {
          setHovered(false);
        }}
        style={({ pressed }) => [
          styles.box,
          checked && styles.boxDone,
          lifted && (checked ? styles.boxDoneHover : styles.boxHover),
          // Empty box: halo only; softGlow also paints a green background that hides the faint mark
          lifted &&
            (checked ? softGlow(colors.status.successFill, { strength: 0.6 }) : styles.halo),
          { transform: [{ translateY: pressed ? 2 : lifted ? -2 : 0 }] },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={checked ? colors.text.onPrimary : colors.brand.primaryLight} />
        ) : checked || (drawing && drawn > 0) ? (
          <View style={[styles.mark, !checked && styles.markGhost]}>
            {PIXEL_CHECK.slice(0, checked ? PIXEL_CHECK.length : drawn).map(([x, y], i) => (
              <View
                key={`${x}-${y}`}
                style={[
                  styles.block,
                  !checked && styles.blockGhost,
                  {
                    left: x * UNIT,
                    // Checked and hovered: the blocks hop in a wave
                    top: y * UNIT - (checked && lifted && i % 2 === 0 ? 1 : 0),
                  },
                ]}
              />
            ))}
          </View>
        ) : null}
        <View pointerEvents="none" style={[styles.corner, styles.cornerTop]} />
        <View pointerEvents="none" style={[styles.corner, styles.cornerBottom]} />
      </Pressable>
      <PixelConfetti burst={burst} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: size.touchTarget, height: size.touchTarget, overflow: 'visible' },
  box: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: 2,
    borderWidth: 3,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.sunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxHover: { borderColor: mix(colors.status.success, colors.border.strong, 0.5) },
  halo: {
    boxShadow: [
      { offsetX: 0, offsetY: 0, blurRadius: 10, color: rgba(colors.status.success, 0.35) },
    ],
  },
  boxDone: {
    backgroundColor: colors.status.successFill,
    borderColor: mix(colors.status.successFill, '#ffffff', 0.35),
  },
  boxDoneHover: { borderColor: mix(colors.status.successFill, '#ffffff', 0.6) },
  mark: { width: 8 * UNIT, height: 6 * UNIT },
  markGhost: { opacity: 0.55 },
  block: {
    position: 'absolute',
    width: UNIT,
    height: UNIT * 2,
    backgroundColor: colors.text.onPrimary,
  },
  blockGhost: { backgroundColor: colors.status.success },
  corner: {
    position: 'absolute',
    width: UNIT,
    height: UNIT,
    backgroundColor: colors.bg.base,
  },
  cornerTop: { top: -UNIT, left: -UNIT },
  cornerBottom: { bottom: -UNIT, right: -UNIT },
});
