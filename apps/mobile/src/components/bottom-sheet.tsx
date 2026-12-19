import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useWide } from '@/features/desktop/use-desktop';
import { colors, columnWidth, radius, space } from '@/theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Modal that rises from the bottom on a phone and is a centered dialog on a wide screen (browser,
 * tablet): tap outside or the system back button to close.
 */
export function BottomSheet({ visible, onClose, children }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[styles.root, wide && styles.rootWide]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
        />
        <View
          style={[
            styles.sheet,
            wide ? styles.dialog : { paddingBottom: insets.bottom + space[16] },
          ]}
          accessibilityViewIsModal
        >
          {wide ? null : <View style={styles.handle} />}
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  rootWide: { justifyContent: 'center', paddingHorizontal: space.screenMargin },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    width: '100%',
    maxWidth: columnWidth,
    alignSelf: 'center',
    gap: space[12],
    backgroundColor: colors.bg.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.border.strong,
    paddingHorizontal: space.screenMargin,
    paddingTop: space[12],
  },
  dialog: {
    maxWidth: 480,
    borderRadius: radius.lg,
    borderBottomWidth: 1,
    paddingTop: space[24],
    paddingBottom: space[24],
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.border.strong,
    marginBottom: space[4],
  },
});
