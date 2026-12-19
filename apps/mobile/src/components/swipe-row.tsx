import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { colors, fontSize, mix, radius, size } from '@/theme';

/** Width of each revealed button: wide enough for a finger and for the label in one line. */
const ACTION_WIDTH = 84;
/** Space between the row and the first button, and between the buttons. */
const GAP = 8;
/** The complete button is wider, and only a long drag with the finger to the right triggers it. */
const COMPLETE_WIDTH = 128;
const COMPLETE_THRESHOLD = 100;
/** Past this much of the edit and delete panel, letting go opens it. */
const THRESHOLD = ACTION_WIDTH * 0.6;

type Props = {
  children: ReactNode;
  /**
   * Dragging the finger to the right completes (or undoes) the item. Leave it out when the item
   * cannot be completed, and that side does not move at all.
   */
  complete?: { label: string; onTrigger: () => void };
  /** Dragging the finger to the left reveals "edit" and "delete"; nothing happens until one is tapped. */
  onEdit: () => void;
  onDelete: () => void;
  /** Corner of the row being swiped, so the buttons behind it have the same shape. */
  corner?: number;
};

type PanelProps = {
  children: ReactNode;
  /** Which edge of the row the panel comes out of. */
  side: 'left' | 'right';
  width: number;
  /** How far the row has moved; the panel moves with it, so the buttons slide out whole. */
  translation?: SharedValue<number> | undefined;
};

/** Buttons of one side. They ride along with the row's edge instead of being uncovered by it. */
function Panel({ children, side, width, translation }: PanelProps) {
  const slide = useAnimatedStyle(() => {
    if (!translation) return {};
    const x = translation.value;
    return { transform: [{ translateX: side === 'left' ? x - width : x + width }] };
  });
  return (
    <Animated.View
      style={[styles.panel, side === 'left' ? styles.panelLeft : styles.panelRight, slide]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Swipe actions of a list row, the same on the phone and on the web: the finger to the right
 * completes it, the finger to the left shows edit and delete. Delete takes a second tap, as on the
 * wide board's row buttons.
 */
export function SwipeRow({ children, complete, onEdit, onDelete, corner = radius.card }: Props) {
  const { t } = useTranslation();
  const swipeable = useRef<SwipeableMethods | null>(null);
  const [confirming, setConfirming] = useState(false);

  const close = (): void => {
    swipeable.current?.close();
  };

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      friction={2}
      overshootLeft={false}
      overshootRight={false}
      leftThreshold={COMPLETE_THRESHOLD}
      rightThreshold={THRESHOLD}
      onSwipeableOpen={(direction) => {
        // The direction is where the row went: 'right' opened the panel on the left, which completes
        // (checked with real drags on react-native-gesture-handler 3.3)
        if (direction === 'right' && complete) {
          // A full drag to the right is the action itself; the row goes back to its place
          complete.onTrigger();
          close();
        }
      }}
      onSwipeableClose={() => {
        setConfirming(false);
      }}
      {...(complete
        ? {
            renderLeftActions: (
              _progress: SharedValue<number>,
              translation: SharedValue<number>,
            ) => (
              <Panel side="left" width={COMPLETE_WIDTH + GAP} translation={translation}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={complete.label}
                  style={[styles.action, styles.complete, { borderRadius: corner }]}
                  onPress={() => {
                    complete.onTrigger();
                    close();
                  }}
                >
                  <Text style={styles.label}>{complete.label}</Text>
                </Pressable>
              </Panel>
            ),
          }
        : {})}
      renderRightActions={(_progress, translation) => (
        <Panel side="right" width={ACTION_WIDTH * 2 + GAP * 2} translation={translation}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('items.swipeEdit')}
            style={[styles.action, styles.edit, { borderRadius: corner }]}
            onPress={() => {
              close();
              onEdit();
            }}
          >
            <Text style={styles.label}>{t('items.swipeEdit')}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(confirming ? 'items.swipeConfirmDelete' : 'items.swipeDelete')}
            style={[styles.action, styles.delete, { borderRadius: corner }]}
            onPress={() => {
              if (!confirming) {
                setConfirming(true);
                return;
              }
              close();
              onDelete();
            }}
          >
            <Text style={styles.label}>
              {t(confirming ? 'items.swipeConfirmDelete' : 'items.swipeDelete')}
            </Text>
          </Pressable>
        </Panel>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  // The panel is as tall as the row; the gap keeps the buttons apart from the row they come out of
  panel: { flexDirection: 'row', gap: GAP },
  panelLeft: { paddingRight: GAP },
  panelRight: { paddingLeft: GAP },
  action: {
    width: ACTION_WIDTH,
    minHeight: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderBottomWidth: 3,
  },
  label: {
    color: colors.text.onPrimary,
    fontSize: fontSize[13],
    fontWeight: '700',
    textAlign: 'center',
  },
  complete: {
    width: COMPLETE_WIDTH,
    backgroundColor: colors.status.successFill,
    borderBottomColor: mix(colors.status.successFill, '#000000', 0.4),
  },
  edit: {
    backgroundColor: colors.brand.primary,
    borderBottomColor: mix(colors.brand.primary, '#000000', 0.4),
  },
  delete: {
    backgroundColor: colors.status.dangerFill,
    borderBottomColor: mix(colors.status.dangerFill, '#000000', 0.4),
  },
});
