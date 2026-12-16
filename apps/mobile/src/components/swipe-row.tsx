import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { colors, fontSize, radius, size } from '@/theme';

/** Width of each revealed button: wide enough for a finger and for the label in one line. */
const ACTION_WIDTH = 88;
/** The complete button is wider, and only a long drag to the right triggers it by itself. */
const COMPLETE_WIDTH = 132;
const COMPLETE_THRESHOLD = 100;
/** Past this much of the edit and delete panel, letting go opens it. */
const THRESHOLD = ACTION_WIDTH * 0.6;

type Props = {
  children: ReactNode;
  /**
   * Swiping to the right completes (or undoes) the item. Leave it out when the item cannot be
   * completed, and that side does not move at all.
   */
  complete?: { label: string; onTrigger: () => void };
  /** Swiping to the left reveals "edit" and "delete". */
  onEdit: () => void;
  onDelete: () => void;
  /** Corner of the row being swiped, so the buttons behind it have the same shape. */
  corner?: number;
};

/**
 * Swipe actions of a list row, the same on the phone and on the web: to the right completes it, to
 * the left shows edit and delete. Delete takes a second tap, as on the wide board's row buttons.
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
      containerStyle={{ borderRadius: corner, overflow: 'hidden' }}
      onSwipeableOpen={(direction) => {
        if (direction === 'left' && complete) {
          // A full swipe to the right is the action itself; the row goes back to its place
          complete.onTrigger();
          close();
        }
      }}
      onSwipeableClose={() => {
        setConfirming(false);
      }}
      {...(complete
        ? {
            renderLeftActions: () => (
              <View style={styles.panel}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={complete.label}
                  style={[styles.action, styles.complete]}
                  onPress={() => {
                    complete.onTrigger();
                    close();
                  }}
                >
                  <Text style={styles.label}>{complete.label}</Text>
                </Pressable>
              </View>
            ),
          }
        : {})}
      renderRightActions={() => (
        <View style={styles.panel}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('items.swipeEdit')}
            style={[styles.action, styles.edit]}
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
            style={[styles.action, styles.delete]}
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
        </View>
      )}
    >
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  panel: { flexDirection: 'row' },
  action: {
    width: ACTION_WIDTH,
    minHeight: size.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  label: {
    color: colors.text.onPrimary,
    fontSize: fontSize[13],
    fontWeight: '700',
    textAlign: 'center',
  },
  complete: { width: COMPLETE_WIDTH, backgroundColor: colors.status.successFill },
  edit: { backgroundColor: colors.brand.primary },
  delete: { backgroundColor: colors.status.dangerFill },
});
