import type { Item, ItemType } from '@nextjourney/contracts';
import { IconPlus, IconSettings } from '@tabler/icons-react-native';
import { type Href, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { chapterProgress, useItems, useMe } from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { TabScreen } from '@/components/tab-screen';
import { colors, radius } from '@/theme';

import { BoardColumn } from './board-column';
import { BoardPanel, type PanelState } from './board-panel';

/** The scenery is drawn this wide and shown from the ground up, in a strip this tall. */
const SCENE_WIDTH = 640;
const SCENE_HEIGHT = 220;

/** Desktop home: top navigation, a low scenery strip, the three lists side by side and a side panel. */
export function DesktopBoard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: me } = useMe();
  const banner = useRef<BannerViewHandle>(null);
  const searchField = useRef<ComponentRef<typeof TextInput>>(null);
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState<PanelState>({ kind: 'idle' });

  // The chosen item follows the cache, so the panel never shows a deleted or stale one
  const dailies = useItems('daily');
  const todos = useItems('todo');
  const habits = useItems('habit');
  const all = [...(dailies.data ?? []), ...(todos.data ?? []), ...(habits.data ?? [])];
  const selectedId = panel.kind === 'edit' ? panel.item.id : null;
  const selected = all.find((item) => item.id === selectedId);
  const shown: PanelState =
    panel.kind === 'edit'
      ? selected
        ? { kind: 'edit', item: selected }
        : { kind: 'idle' }
      : panel;

  // Keyboard: N creates, / searches, Escape closes the panel
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanel({ kind: 'idle' });
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea') || event.metaKey || event.ctrlKey) return;
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault();
        setPanel({ kind: 'new' });
      }
      if (event.key === '/') {
        event.preventDefault();
        searchField.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const select = (item: Item): void => {
    setPanel({ kind: 'edit', item });
  };

  const links: { label: string; href: Href | null }[] = [
    { label: t('desktop.board'), href: null },
    { label: t('desktop.story'), href: '/story/timeline' },
    { label: t('desktop.achievements'), href: '/achievements' },
    { label: t('desktop.history'), href: '/history' },
  ];

  const column = (type: ItemType, title: string, addLabel: string, emptyTitle: string) => (
    <BoardColumn
      type={type}
      title={title}
      addLabel={addLabel}
      emptyTitle={emptyTitle}
      bannerRef={banner}
      search={search}
      selectedId={selectedId}
      onSelect={select}
    />
  );

  return (
    <View style={styles.page}>
      <View style={styles.bar}>
        <Text style={styles.brand}>{t('auth.welcomeTitle')}</Text>
        {links.map((link) => (
          <Pressable
            key={link.label}
            accessibilityRole="link"
            onPress={() => {
              if (link.href) router.push(link.href);
            }}
            style={[styles.link, !link.href && styles.linkOn]}
          >
            <Text style={[styles.linkText, !link.href && styles.linkTextOn]}>{link.label}</Text>
          </Pressable>
        ))}
        <View style={styles.spacer} />
        <TextInput
          ref={searchField}
          style={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder={t('desktop.search')}
          placeholderTextColor={colors.text.muted}
          accessibilityLabel={t('desktop.search')}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setPanel({ kind: 'new' });
          }}
          style={styles.create}
        >
          <IconPlus size={16} color={colors.text.onPrimary} strokeWidth={2.5} />
          <Text style={styles.createText}>{t('items.newItem')}</Text>
        </Pressable>
        <Text style={styles.coins}>
          {me?.player.coins ?? 0} {t('home.coins')}
        </Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={t('desktop.settings')}
          onPress={() => {
            router.push('/settings');
          }}
          style={styles.settings}
        >
          <IconSettings size={20} color={colors.text.secondary} strokeWidth={2} />
        </Pressable>
      </View>

      <View style={styles.main}>
        <TabScreen
          title={t('desktop.board')}
          bannerRef={banner}
          frameBanner={(scene) => (
            <View style={styles.strip}>
              <View style={styles.hero}>
                <Text style={styles.heroName} accessibilityRole="header">
                  {t('home.greeting', { name: me?.character?.name ?? me?.user.name ?? '' })}
                </Text>
                <Text style={styles.heroLevel}>
                  {t('desktop.level', {
                    level: me?.player.level ?? 1,
                    current: me?.player.expInLevel ?? 0,
                    target: me?.player.expForNextLevel ?? 0,
                  })}
                </Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${chapterProgress(me) * 100}%` }]} />
                </View>
                <View style={styles.heroLinks}>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => {
                      router.push('/settings/character');
                    }}
                    style={styles.heroLink}
                  >
                    <Text style={styles.heroLinkText}>{t('qg.changeCharacter')}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="link"
                    onPress={() => {
                      router.push('/story/change');
                    }}
                    style={styles.heroLink}
                  >
                    <Text style={styles.heroLinkText}>{t('qg.changeStory')}</Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.scene}>
                <View style={styles.sceneArt}>{scene}</View>
              </View>
            </View>
          )}
          debug={false}
        >
          <View style={styles.columns}>
            {column('daily', t('dailies.title'), t('desktop.newDaily'), t('dailies.empty'))}
            {column('todo', t('todos.title'), t('desktop.newTodo'), t('todos.empty'))}
            {column('habit', t('habits.title'), t('desktop.newHabit'), t('habits.empty'))}
            <BoardPanel
              state={shown}
              newType="todo"
              onClose={() => {
                setPanel({ kind: 'idle' });
              }}
            />
          </View>
        </TabScreen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg.base },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 56,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.subtle,
  },
  brand: {
    color: colors.brand.primaryLight,
    fontSize: 18,
    fontFamily: 'PixelifySans_700Bold',
    marginRight: 20,
  },
  link: { paddingHorizontal: 12, height: 34, justifyContent: 'center', borderRadius: radius.sm },
  linkOn: { backgroundColor: colors.bg.surface },
  linkText: { color: colors.text.secondary, fontSize: 14 },
  linkTextOn: { color: colors.text.primary, fontWeight: '600' },
  spacer: { flex: 1 },
  search: {
    width: 220,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border.strong,
    color: colors.text.primary,
    fontSize: 14,
  },
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.brand.primary,
    borderBottomWidth: 3,
    borderBottomColor: colors.brand.primaryDark,
  },
  createText: { color: colors.text.onPrimary, fontSize: 14, fontFamily: 'PixelifySans_700Bold' },
  coins: { color: colors.brand.gold, fontSize: 13, fontWeight: '700', marginHorizontal: 8 },
  settings: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  strip: {
    flexDirection: 'row',
    height: SCENE_HEIGHT,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.bg.sunken,
  },
  hero: { flex: 1, justifyContent: 'center', gap: 8, paddingHorizontal: 24 },
  heroName: { color: colors.text.primary, fontSize: 26, fontFamily: 'PixelifySans_700Bold' },
  heroLevel: { color: colors.brand.primaryLight, fontSize: 14 },
  track: { height: 8, maxWidth: 360, borderRadius: 4, backgroundColor: colors.border.subtle },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.brand.primary },
  heroLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  heroLink: {
    height: 32,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border.strong,
  },
  heroLinkText: { color: colors.text.secondary, fontSize: 13 },
  scene: {
    width: SCENE_WIDTH,
    height: SCENE_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  sceneArt: { width: SCENE_WIDTH },
  columns: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 0 },
});
