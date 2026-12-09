import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius } from '@/theme';

const SHOWN_MS = 5000;

type Props = { message: string | null; onUndo: (() => void) | null; onHidden: () => void };

/** Reward notice of the desktop board, with the way back right on it. */
export function UndoToast({ message, onUndo, onHidden }: Props) {
  const { t } = useTranslation();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onHidden, SHOWN_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [message, onHidden]);

  if (!message) return null;
  return (
    <View style={styles.toast} accessibilityLiveRegion="polite">
      <Text style={styles.text}>{message}</Text>
      {onUndo ? (
        <Pressable accessibilityRole="button" onPress={onUndo} style={styles.action}>
          <Text style={styles.undo}>{t('history.undo')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderLeftWidth: 4,
    borderColor: colors.border.strong,
    borderLeftColor: colors.status.success,
    backgroundColor: colors.bg.raised,
  },
  text: { flexShrink: 1, color: colors.text.primary, fontSize: 13, fontWeight: '700' },
  action: { minHeight: 40, justifyContent: 'center' },
  undo: { color: colors.brand.primaryLight, fontSize: 13, fontWeight: '700' },
});
