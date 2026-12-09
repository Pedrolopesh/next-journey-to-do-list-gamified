import {
  IconBook2,
  IconHistory,
  IconHome,
  IconLogout,
  IconPlus,
  IconSettings,
  IconSparkles,
  IconTrophy,
  IconUser,
} from '@tabler/icons-react-native';
import { type Href, usePathname } from 'expo-router';
import { type ComponentProps, type ComponentRef, type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useMe } from '@/api/queries';
import { CharacterPreview } from '@/components/character-preview';
import { CoinsInfoModal } from '@/components/info-modals';
import { PixelArt } from '@/components/pixel-art';
import { useSignOut } from '@/features/auth/use-sign-out';
import { useBoardStore } from '@/features/desktop/board-store';
import { useGo } from '@/features/desktop/use-go';
import { characterLayers } from '@/features/qg/character-layers';
import { useTourStore } from '@/features/tour/tour-store';
import { colors, ledge, radius } from '@/theme';

import { QuestButton } from './quest-button';
import { QuestInput } from './quest-input';

const logo = require('../../../assets/images/logo-livro.png') as number;

const BAR_HEIGHT = 64;

type Props = {
  /** Where the guided tour points; only the board gives them. */
  linksRef?: ComponentProps<typeof View>['ref'];
  newRef?: ComponentProps<typeof View>['ref'];
  searchRef?: Ref<ComponentRef<typeof TextInput>>;
  /** On the board the panel opens in place; elsewhere the bar goes to the board first. */
  onNew?: () => void;
};

/** Top navigation of the desktop layout, the same on every page. */
export function TopBar({ linksRef, newRef, searchRef, onNew }: Props) {
  const { t } = useTranslation();
  const path = usePathname();
  const go = useGo();
  const { data: me } = useMe();
  const { signOut } = useSignOut();
  const search = useBoardStore((state) => state.search);
  const [menu, setMenu] = useState(false);
  const [coinsInfo, setCoinsInfo] = useState(false);
  const board = onNew !== undefined;

  const links: { label: string; href: Href; Icon: typeof IconHome }[] = [
    { label: t('desktop.board'), href: '/', Icon: IconHome },
    { label: t('desktop.story'), href: '/story/timeline', Icon: IconBook2 },
    { label: t('desktop.achievements'), href: '/achievements', Icon: IconTrophy },
    { label: t('desktop.history'), href: '/history', Icon: IconHistory },
  ];

  const entry = (label: string, Icon: typeof IconHome, onPress: () => void, danger = false) => (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      onPress={() => {
        setMenu(false);
        onPress();
      }}
      style={(state) => [
        styles.entry,
        (state as { hovered?: boolean }).hovered && styles.entryHover,
      ]}
    >
      <Icon size={16} color={danger ? colors.status.danger : colors.text.primary} strokeWidth={2} />
      <Text style={[styles.entryText, danger && styles.entryDanger]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.bar}>
      <Image source={logo} style={styles.logo} accessibilityIgnoresInvertColors />
      <Text style={styles.brand} numberOfLines={1}>
        {t('auth.welcomeTitle')}
      </Text>
      <View ref={linksRef} style={styles.links}>
        {links.map(({ label, href, Icon }) => (
          <QuestButton
            key={label}
            link
            label={label}
            icon={<Icon size={16} color={colors.text.primary} strokeWidth={2} />}
            selected={href === path}
            onPress={() => {
              go(href);
            }}
          />
        ))}
      </View>
      <View style={styles.spacer} />
      <QuestInput
        ref={searchRef}
        box={styles.search}
        value={search}
        onChangeText={useBoardStore.getState().setSearch}
        onSubmitEditing={() => {
          if (!board) go('/');
        }}
        placeholder={t('desktop.search')}
        accessibilityLabel={t('desktop.search')}
      />
      <View ref={newRef}>
        <QuestButton
          primary
          label={t('items.newItem')}
          icon={<IconPlus size={16} color={colors.text.onPrimary} strokeWidth={2.5} />}
          onPress={() => {
            if (onNew) {
              onNew();
              return;
            }
            useBoardStore.getState().requestNew(true);
            go('/');
          }}
        />
      </View>
      {/* The board already shows the coins in its own counter */}
      {board ? null : (
        <QuestButton
          label={String(me?.player.coins ?? 0)}
          accessibilityLabel={t('progress.coins', { count: me?.player.coins ?? 0 })}
          icon={<PixelArt name="coin" size={18} />}
          onPress={() => {
            setCoinsInfo(true);
          }}
        />
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('desktop.accountMenu')}
        onPress={() => {
          setMenu(true);
        }}
        style={({ pressed }) => [styles.avatar, ledge(colors.brand.primary, pressed)]}
      >
        <View style={styles.avatarArt} pointerEvents="none">
          <CharacterPreview layers={characterLayers(me?.character ?? null)} />
        </View>
      </Pressable>

      <Modal
        transparent
        visible={menu}
        onRequestClose={() => {
          setMenu(false);
        }}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityLabel={t('story.close')}
          onPress={() => {
            setMenu(false);
          }}
        >
          <View style={styles.menu} accessibilityRole="menu">
            {entry(t('tabs.profile'), IconUser, () => {
              go('/profile');
            })}
            {entry(t('profile.settings'), IconSettings, () => {
              go('/settings');
            })}
            {entry(t('tour.replay'), IconSparkles, () => {
              go('/');
              useTourStore.getState().replay();
            })}
            {entry(
              t('auth.logout'),
              IconLogout,
              () => {
                void signOut();
              },
              true,
            )}
          </View>
        </Pressable>
      </Modal>
      <CoinsInfoModal
        visible={coinsInfo}
        coins={me?.player.coins ?? 0}
        onClose={() => {
          setCoinsInfo(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: BAR_HEIGHT,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  logo: { width: 32, height: 28 },
  brand: {
    color: colors.brand.primaryLight,
    fontSize: 18,
    fontFamily: 'PixelifySans_700Bold',
    marginRight: 12,
    flexShrink: 0,
  },
  links: { flexDirection: 'row', gap: 12 },
  spacer: { flex: 1 },
  search: { width: 220, flexShrink: 1 },
  avatar: {
    width: 40,
    height: 40,
    overflow: 'hidden',
    borderRadius: 6,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.sunken,
  },
  // the preview is far wider than the button: only its middle, where the hero stands, shows
  avatarArt: { position: 'absolute', width: 92, left: -28, top: -14 },
  backdrop: { flex: 1 },
  menu: {
    position: 'absolute',
    top: BAR_HEIGHT - 4,
    right: 20,
    minWidth: 220,
    padding: 8,
    gap: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border.strong,
    backgroundColor: colors.bg.raised,
  },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 36,
    paddingHorizontal: 8,
    borderRadius: 4,
  },
  entryHover: { backgroundColor: colors.bg.surface },
  entryText: { color: colors.text.primary, fontSize: 14 },
  entryDanger: { color: colors.status.danger },
});
