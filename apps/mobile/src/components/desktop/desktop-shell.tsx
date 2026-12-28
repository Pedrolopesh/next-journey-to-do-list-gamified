import {
  IconBook2,
  IconCategory,
  IconDeviceLaptop,
  IconFileText,
  IconKey,
  IconLock,
  IconLogout,
  IconSettings,
  IconShirt,
  IconTrash,
  IconUser,
} from '@tabler/icons-react-native';
import { type Href, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FadeIn } from '@/components/fade-in';
import { useSignOut } from '@/features/auth/use-sign-out';
import type { ShellPage } from '@/features/desktop/shell-context';
import { useTablet } from '@/features/desktop/use-desktop';
import { useGo } from '@/features/desktop/use-go';
import { colors, ledge, pixelText, radius } from '@/theme';

/** Widest a form or a text page gets, so the lines stay readable. */
const READING_WIDTH = 880;
/** Galleries use the whole window. */
const FULL_WIDTH_PATHS = ['/achievements', '/profile', '/settings/character', '/story/change'];

const isAccount = (path: string): boolean =>
  path === '/profile' || path.startsWith('/settings') || path.startsWith('/legal');

/**
 * Page below the top bar. The account pages also get their menu: beside the content on desktop,
 * a row of tabs above it on a tablet.
 */
export function DesktopShell({
  children,
  stacked = false,
}: {
  children: ReactNode;
  /** Puts the parts of the page one under the other. */
  stacked?: boolean;
}) {
  const path = usePathname();
  const tablet = useTablet();
  const insets = useSafeAreaInsets();
  const account = isAccount(path);
  const column = stacked || (tablet && account);
  return (
    <View style={styles.page}>
      <View
        style={[
          styles.body,
          column && styles.stacked,
          { paddingBottom: Math.max(16, insets.bottom) },
        ]}
      >
        {account ? <AccountMenu row={tablet} /> : null}
        <FadeIn style={[styles.pageBody, column && styles.stacked]}>{children}</FadeIn>
      </View>
    </View>
  );
}

/** A stacked screen as a desktop page: title and content in one panel. */
export function renderShell({ title, children, scroll }: ShellPage): ReactNode {
  return (
    <DesktopShell>
      <Page title={title} scroll={scroll}>
        {children}
      </Page>
    </DesktopShell>
  );
}

function Page({ title, children, scroll }: ShellPage) {
  const full = FULL_WIDTH_PATHS.includes(usePathname());
  const tablet = useTablet();
  const Body = scroll ? ScrollView : View;
  const content = [styles.content, tablet && styles.contentTablet, !full && styles.reading];
  return (
    <View style={styles.panel}>
      <Body
        style={styles.fill}
        {...(scroll ? { keyboardShouldPersistTaps: 'handled' as const } : {})}
      >
        <View style={[content, !scroll && styles.fill]}>
          <Text style={styles.title} accessibilityRole="header">
            {pixelText(title)}
          </Text>
          {children}
        </View>
      </Body>
    </View>
  );
}

function AccountMenu({ row: sideways }: { row: boolean }) {
  const { t } = useTranslation();
  const path = usePathname();
  const go = useGo();
  const { signOut, signingOut } = useSignOut();

  const items: {
    label: string;
    href: Href;
    at: string;
    Icon: typeof IconUser;
    danger?: boolean;
  }[] = [
    { label: t('tabs.profile'), href: '/profile', at: '/profile', Icon: IconUser },
    {
      label: t('profile.customize'),
      href: '/settings/character',
      at: '/settings/character',
      Icon: IconShirt,
    },
    {
      label: t('settings.categories'),
      href: '/settings/categories',
      at: '/settings/categories',
      Icon: IconCategory,
    },
    {
      label: t('sessions.title'),
      href: '/settings/sessions',
      at: '/settings/sessions',
      Icon: IconDeviceLaptop,
    },
    {
      label: t('tokens.title'),
      href: '/settings/tokens',
      at: '/settings/tokens',
      Icon: IconKey,
    },
    { label: t('profile.settings'), href: '/settings', at: '/settings', Icon: IconSettings },
    {
      label: t('credits.title'),
      href: '/settings/credits',
      at: '/settings/credits',
      Icon: IconBook2,
    },
    {
      label: t('legal.terms'),
      href: { pathname: '/legal/[slug]', params: { slug: 'terms' } },
      at: '/legal/terms',
      Icon: IconFileText,
    },
    {
      label: t('legal.privacy'),
      href: { pathname: '/legal/[slug]', params: { slug: 'privacy' } },
      at: '/legal/privacy',
      Icon: IconLock,
    },
    {
      label: t('settings.delete'),
      href: '/settings/delete-account',
      at: '/settings/delete-account',
      Icon: IconTrash,
      danger: true,
    },
  ];

  const row = (
    label: string,
    Icon: typeof IconUser,
    onPress: () => void,
    { selected = false, danger = false, busy = false } = {},
  ) => (
    <Pressable
      key={label}
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityState={{ selected, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.item,
        sideways && styles.tab,
        ledge(selected ? colors.brand.primaryLight : colors.brand.primaryDark, pressed),
        selected && styles.itemSelected,
      ]}
    >
      {sideways ? null : (
        <Icon
          size={18}
          color={danger ? colors.status.danger : colors.text.primary}
          strokeWidth={2}
        />
      )}
      <Text style={[styles.itemText, danger && styles.itemDanger]} numberOfLines={1}>
        {pixelText(label)}
      </Text>
    </Pressable>
  );

  const rows = (
    <>
      {items.map(({ label, href, at, Icon, danger }) =>
        row(
          label,
          Icon,
          () => {
            if (at !== path) go(href);
          },
          { selected: at === path, danger: danger ?? false },
        ),
      )}
      {sideways ? null : <View style={styles.rule} />}
      {row(
        t('auth.logout'),
        IconLogout,
        () => {
          void signOut();
        },
        { busy: signingOut },
      )}
    </>
  );

  // Tabs wrap to a second line, so none of them hides past the edge
  return sideways ? (
    <View style={styles.tabs}>{rows}</View>
  ) : (
    <ScrollView style={styles.menu} contentContainerStyle={styles.menuContent}>
      {rows}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg.base },
  body: { flex: 1, flexDirection: 'row', gap: 12, padding: 16, minHeight: 0 },
  panel: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: radius.sm,
    backgroundColor: colors.bg.surface,
  },
  fill: { flex: 1 },
  pageBody: { flexDirection: 'row', gap: 12, minHeight: 0 },
  stacked: { flexDirection: 'column' },
  contentTablet: { padding: 16 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tab: { height: 44 },
  content: { padding: 32, gap: 12 },
  reading: { width: '100%', maxWidth: READING_WIDTH },
  title: {
    color: colors.text.primary,
    fontSize: 22,
    fontFamily: 'PixelifySans_700Bold',
    marginBottom: 8,
  },
  menu: {
    width: 260,
    flexGrow: 0,
    borderRadius: radius.sm,
    backgroundColor: colors.bg.surface,
  },
  menuContent: { padding: 8, gap: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.raised,
  },
  itemSelected: { borderColor: colors.brand.primaryLight, backgroundColor: colors.bg.selected },
  itemText: {
    flexShrink: 1,
    color: colors.text.primary,
    fontSize: 14,
    fontFamily: 'PixelifySans_500Medium',
  },
  itemDanger: { color: colors.status.danger },
  rule: { height: 1, marginVertical: 4, backgroundColor: colors.border.subtle },
});
