import { IconChevronLeft } from '@tabler/icons-react-native';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useShell } from '@/features/desktop/shell-context';
import { colors, fontSize, ledge, radius, size, space } from '@/theme';

type Props = {
  title: string;
  children: ReactNode;
  scroll?: boolean;
  canGoBack?: boolean;
  /** False while something on the screen is dragged, so the page does not scroll under the finger. */
  scrollEnabled?: boolean;
};

/** Frame for stacked screens (story, achievements, settings): title and a 44 pt back button. */
export function ScreenFrame({
  title,
  children,
  scroll = true,
  canGoBack = true,
  scrollEnabled = true,
}: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;
  const shell = useShell();
  // Desktop: the top bar and the menu take the place of the back button
  if (shell) return shell({ title, children, scroll });

  return (
    // The keyboard pushes the content up, so a field near the bottom never hides behind it
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        {canGoBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => {
              router.back();
            }}
            style={({ pressed }) => [styles.back, ledge(colors.brand.primary, pressed)]}
          >
            <IconChevronLeft size={22} color={colors.text.primary} strokeWidth={2} />
          </Pressable>
        ) : null}
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </View>
      <Body
        style={styles.body}
        {...(scroll
          ? {
              contentContainerStyle: styles.content,
              keyboardShouldPersistTaps: 'handled' as const,
              scrollEnabled,
            }
          : {})}
      >
        {scroll ? children : <View style={[styles.content, styles.fill]}>{children}</View>}
      </Body>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg.base },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[8],
    paddingHorizontal: space[8],
    minHeight: size.touchTarget + space[8],
  },
  back: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.sm,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: colors.text.primary,
    fontSize: fontSize[20],
    fontWeight: '600',
    flex: 1,
    paddingLeft: space[8],
  },
  body: { flex: 1 },
  fill: { flex: 1 },
  content: { padding: space.screenMargin, gap: space[12], paddingBottom: space[40] },
});
