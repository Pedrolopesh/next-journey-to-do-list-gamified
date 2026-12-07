import type { Item, ItemType } from '@nextjourney/contracts';
import { IconPlus, IconSettings } from '@tabler/icons-react-native';
import { type Href, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { chapterProgress, useHome, useItems, useMe } from '@/api/queries';
import type { BannerViewHandle } from '@/banner/banner-view';
import { CoinsInfoModal } from '@/components/info-modals';
import { TabScreen } from '@/components/tab-screen';
import { colors, radius } from '@/theme';

import { BoardColumn } from './board-column';
import { BoardPanel, type PanelState } from './board-panel';
import { IndicatorCard } from './indicator-card';
import { QuestButton } from './quest-button';
import { QuestInput } from './quest-input';

/** The scenery is drawn this wide and shown from the ground up, in a strip this tall. */
const SCENE_WIDTH = 640;
const SCENE_HEIGHT = 220;

/** Desktop home: top navigation, a low scenery strip, the three lists side by side and a side panel. */
export function DesktopBoard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: me } = useMe();
  const home = useHome();
  const [coinsInfo, setCoinsInfo] = useState(false);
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
          <QuestButton
            key={link.label}
            link
            label={link.label}
            selected={!link.href}
            onPress={() => {
              if (link.href) router.push(link.href);
            }}
          />
        ))}
        <View style={styles.spacer} />
        <QuestInput
          ref={searchField}
          box={styles.search}
          value={search}
          onChangeText={setSearch}
          placeholder={t('desktop.search')}
          accessibilityLabel={t('desktop.search')}
        />
        <QuestButton
          primary
          label={t('items.newItem')}
          icon={<IconPlus size={16} color={colors.text.onPrimary} strokeWidth={2.5} />}
          onPress={() => {
            setPanel({ kind: 'new' });
          }}
        />
        <QuestButton
          link
          accessibilityLabel={t('desktop.settings')}
          icon={<IconSettings size={20} color={colors.text.primary} strokeWidth={2} />}
          onPress={() => {
            router.push('/settings');
          }}
        />
      </View>

      <View style={styles.main}>
        <TabScreen
          title={t('desktop.board')}
          bannerRef={banner}
          frameBanner={(scene) => (
            <View style={styles.strip}>
              <View style={styles.summary}>
                <View style={styles.summaryContent}>
                  <View style={styles.heroTop}>
                    <Text style={styles.heroName} accessibilityRole="header" numberOfLines={1}>
                      {me?.character?.name ?? me?.user.name ?? ''}
                    </Text>
                    <QuestButton
                      link
                      small
                      label={t('desktop.character')}
                      accessibilityLabel={t('qg.changeCharacter')}
                      onPress={() => {
                        router.push('/settings/character');
                      }}
                    />
                    <QuestButton
                      link
                      small
                      label={t('desktop.changeStory')}
                      accessibilityLabel={t('qg.changeStory')}
                      onPress={() => {
                        router.push('/story/change');
                      }}
                    />
                  </View>
                  <Text style={styles.heroLevel} numberOfLines={1}>
                    {t('desktop.level', {
                      level: me?.player.level ?? 1,
                      current: me?.player.expInLevel ?? 0,
                      target: me?.player.expForNextLevel ?? 0,
                    })}
                    {me ? (
                      <Text style={styles.heroLeft}>
                        {'  '}
                        {t('desktop.expLeft', {
                          left: me.player.expForNextLevel - me.player.expInLevel,
                          level: me.player.level + 1,
                        })}
                      </Text>
                    ) : null}
                  </Text>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${chapterProgress(me) * 100}%` }]} />
                  </View>
                  <View style={styles.counters}>
                    <IndicatorCard
                      art="dailies"
                      value={home.data?.counters.pendingDailies ?? 0}
                      label={t('home.pendingDailies')}
                    />
                    <IndicatorCard
                      art="streak"
                      value={home.data?.counters.bestStreak ?? 0}
                      label={t('home.bestStreak')}
                    />
                    <IndicatorCard
                      art="coin"
                      gold
                      value={me?.player.coins ?? 0}
                      label={t('home.coins')}
                      onPress={() => {
                        setCoinsInfo(true);
                      }}
                    />
                  </View>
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
  spacer: { flex: 1 },
  search: { width: 220 },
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
  summary: { flex: 1, minWidth: 420, justifyContent: 'center', paddingHorizontal: 16 },
  summaryContent: { gap: 8, maxWidth: 520 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroName: {
    flex: 1,
    color: colors.text.primary,
    fontSize: 24,
    fontFamily: 'PixelifySans_700Bold',
  },
  heroLevel: { color: colors.brand.primaryLight, fontSize: 13, fontWeight: '700' },
  track: { height: 14, borderRadius: 3, backgroundColor: colors.border.subtle, overflow: 'hidden' },
  fill: { height: 14, backgroundColor: colors.brand.primaryLight },
  heroLeft: { color: colors.text.secondary, fontSize: 12, fontWeight: '400' },
  counters: { flexDirection: 'row', gap: 10, marginTop: 4 },
  // the scenery has its own side of the strip, with nothing drawn over it
  scene: {
    width: SCENE_WIDTH,
    flexShrink: 1,
    height: SCENE_HEIGHT,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  // narrower than the drawing, it shrinks whole, so the hero never falls outside
  sceneArt: { width: '100%', maxWidth: SCENE_WIDTH },
  columns: { flex: 1, flexDirection: 'row', gap: 12, minHeight: 0 },
});
